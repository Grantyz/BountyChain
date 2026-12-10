import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Keypair, Operation, TransactionBuilder } from 'stellar-sdk';
import * as StellarSdk from 'stellar-sdk';
import { StellarService } from './stellar.service';

export interface PayoutPathQuote {
  /** Asset the platform sends (the asset the bounty was funded in). */
  sourceAsset: string;
  /** Amount the platform sends, as a decimal string. */
  sourceAmount: string;
  /** Asset the contributor receives. */
  destinationAsset: string;
  /** Amount the contributor receives according to Horizon's best path. */
  destinationAmount: string;
  /** Intermediate assets in the path, encoded as `CODE:ISSUER` (or `XLM`). */
  path: string[];
}

export interface PayoutPaymentResult {
  transactionHash: string;
  ledger: number;
  /** Asset actually delivered to the recipient. */
  deliveredAsset: string;
  /** Amount actually delivered to the recipient. */
  deliveredAmount: number;
  /** True when a path payment converted the escrow asset into another asset. */
  converted: boolean;
}

/**
 * Handles native XLM (or other asset) payment transfers via Stellar Horizon.
 *
 * Uses the configured admin keypair as the source account. Intended for
 * payout job execution where the platform wallet disburses funds to a
 * recipient.
 *
 * Dependencies on the Horizon server and network passphrase are provided
 * by the shared {@link StellarService} infrastructure service.
 */
@Injectable()
export class StellarPaymentService {
  private readonly logger = new Logger(StellarPaymentService.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly stellar: StellarService,
  ) {}

  private getSourceKeypair(): Keypair {
    const secretKey =
      this.configService.get<string>('SOROBAN_SECRET_KEY') ||
      this.configService.get<string>('STELLAR_ADMIN_SECRET');

    if (!secretKey) {
      throw new Error('No Stellar secret key configured for payments');
    }

    return Keypair.fromSecret(secretKey);
  }

  /**
   * Resolves an asset descriptor to a Stellar SDK asset.
   *
   * Accepts `XLM` (native), `CODE` (issued by the fallback account) and
   * `CODE:ISSUER` (issued by an explicit account).
   */
  private resolveAsset(
    asset: string,
    issuerFallback: string,
  ): StellarSdk.Asset {
    const normalized = asset.trim();
    if (normalized.toUpperCase() === 'XLM') {
      return StellarSdk.Asset.native();
    }

    const [code, issuer] = normalized.split(':');
    return new StellarSdk.Asset(code, issuer || issuerFallback);
  }

  private encodeAsset(asset: any): string {
    if (asset?.isNative?.() || asset?.getCode?.() === 'XLM') {
      return 'XLM';
    }
    const code = asset?.getCode?.() ?? asset?.code;
    const issuer = asset?.getIssuer?.() ?? asset?.issuer;
    return issuer ? `${code}:${issuer}` : String(code ?? '');
  }

  /**
   * Returns the best Horizon path for sending `sourceAmount` of `sourceAsset`
   * and delivering `destinationAsset`, or `null` when no path exists.
   */
  async findPathQuote(
    sourceAsset: string,
    sourceAmount: number,
    destinationAsset: string,
  ): Promise<PayoutPathQuote | null> {
    const sourceKeypair = this.getSourceKeypair();
    const horizon = this.stellar.getHorizon();

    const sendAsset = this.resolveAsset(sourceAsset, sourceKeypair.publicKey());
    const destAsset = this.resolveAsset(
      destinationAsset,
      sourceKeypair.publicKey(),
    );

    const pathRequest = horizon.strictSendPaths(
      sendAsset,
      sourceAmount.toFixed(7),
      [destAsset],
    ) as unknown as Promise<{ records?: any[] }>;
    const paths = await pathRequest;

    const best = paths.records?.[0];
    if (!best) {
      return null;
    }

    return {
      sourceAsset,
      sourceAmount: sourceAmount.toFixed(7),
      destinationAsset,
      destinationAmount: best.destination_amount,
      path: (best.path ?? []).map((hop: any) => this.encodeAsset(hop)),
    };
  }

  /**
   * Sends a strict-send path payment: the platform sends exactly
   * `sendAmount` of `sendAsset` and the recipient receives at least
   * `destMin` of `destAsset`.
   */
  async sendPathPayment(params: {
    recipientAddress: string;
    sendAsset: string;
    sendAmount: number;
    destAsset: string;
    destMin: number;
    path: string[];
  }): Promise<{ transactionHash: string; ledger: number }> {
    const sourceKeypair = this.getSourceKeypair();
    const horizon = this.stellar.getHorizon();
    const sourceAccount = await horizon.loadAccount(sourceKeypair.publicKey());

    const tx = new TransactionBuilder(sourceAccount, {
      fee: (await this.stellar.getBaseFeeInStroops()).toString(),
      networkPassphrase: this.stellar.getNetworkPassphrase(),
    })
      .addOperation(
        Operation.pathPaymentStrictSend({
          sendAsset: this.resolveAsset(
            params.sendAsset,
            sourceKeypair.publicKey(),
          ),
          sendAmount: params.sendAmount.toFixed(7),
          destination: params.recipientAddress,
          destAsset: this.resolveAsset(
            params.destAsset,
            sourceKeypair.publicKey(),
          ),
          destMin: params.destMin.toFixed(7),
          path: params.path.map((hop) =>
            this.resolveAsset(hop, sourceKeypair.publicKey()),
          ),
        }),
      )
      .setTimeout(30)
      .build();

    tx.sign(sourceKeypair);

    const result = await horizon.submitTransaction(tx);

    return {
      transactionHash: result.hash,
      ledger: (result as any).ledger ?? 0,
    };
  }

  /**
   * Pays a contributor in their preferred asset using a Stellar path payment.
   *
   * The conversion is best-effort: when Horizon finds no path, or when the
   * path payment fails for any reason, the payout is retried as a direct
   * payment in the original escrow asset so a conversion problem can never
   * block a contributor's reward.
   */
  async sendPaymentWithConversion(params: {
    recipientAddress: string;
    amount: number;
    asset: string;
    preferredAsset?: string | null;
    slippageBps?: number;
  }): Promise<PayoutPaymentResult> {
    const { recipientAddress, amount, asset, preferredAsset } = params;
    const fallback = async (): Promise<PayoutPaymentResult> => {
      const result = await this.sendPayment(recipientAddress, amount, asset);
      return {
        ...result,
        deliveredAsset: asset,
        deliveredAmount: amount,
        converted: false,
      };
    };

    if (
      !preferredAsset ||
      preferredAsset.toUpperCase() === asset.toUpperCase()
    ) {
      return fallback();
    }

    let quote: PayoutPathQuote | null = null;
    try {
      quote = await this.findPathQuote(asset, amount, preferredAsset);
    } catch (error) {
      this.logger.warn(
        `Path lookup failed for ${asset} -> ${preferredAsset}; paying in ${asset}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
    }

    if (!quote) {
      this.logger.log(
        `No conversion path from ${asset} to ${preferredAsset}; paying in ${asset}`,
      );
      return fallback();
    }

    const configuredSlippage = Number(
      this.configService.get<number | string>('PAYOUT_PATH_SLIPPAGE_BPS', 100),
    );
    const slippageBps = Math.min(
      5000,
      Math.max(
        0,
        Number.isFinite(params.slippageBps)
          ? (params.slippageBps as number)
          : Number.isFinite(configuredSlippage)
            ? configuredSlippage
            : 100,
      ),
    );
    const quotedAmount = Number(quote.destinationAmount);
    const destMin = Math.max(
      0,
      Math.floor(quotedAmount * (1 - slippageBps / 10_000) * 10_000_000) /
        10_000_000,
    );

    try {
      const result = await this.sendPathPayment({
        recipientAddress,
        sendAsset: asset,
        sendAmount: amount,
        destAsset: preferredAsset,
        destMin,
        path: quote.path,
      });

      return {
        ...result,
        deliveredAsset: preferredAsset,
        deliveredAmount: quotedAmount,
        converted: true,
      };
    } catch (error) {
      this.logger.warn(
        `Path payment ${asset} -> ${preferredAsset} failed; falling back to ${asset}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      return fallback();
    }
  }

  /**
   * Send a native XLM (or other asset) payment via Stellar Horizon.
   *
   * Uses the configured admin keypair (`SOROBAN_SECRET_KEY` /
   * `STELLAR_ADMIN_SECRET`) as the source account.  Intended for payout
   * job execution where the platform wallet disburses funds to a recipient.
   */
  async sendPayment(
    recipientAddress: string,
    amount: number,
    asset: string = 'XLM',
  ): Promise<{ transactionHash: string; ledger: number }> {
    const sourceKeypair = this.getSourceKeypair();
    const horizon = this.stellar.getHorizon();
    const sourceAccount = await horizon.loadAccount(sourceKeypair.publicKey());

    const paymentAsset =
      asset === 'XLM'
        ? StellarSdk.Asset.native()
        : new StellarSdk.Asset(asset, sourceKeypair.publicKey());

    const tx = new TransactionBuilder(sourceAccount, {
      fee: (await this.stellar.getBaseFeeInStroops()).toString(),
      networkPassphrase: this.stellar.getNetworkPassphrase(),
    })
      .addOperation(
        Operation.payment({
          destination: recipientAddress,
          asset: paymentAsset,
          amount: amount.toFixed(7),
        }),
      )
      .setTimeout(30)
      .build();

    tx.sign(sourceKeypair);

    const result = await horizon.submitTransaction(tx);

    return {
      transactionHash: result.hash,
      ledger: (result as any).ledger ?? 0,
    };
  }
}
