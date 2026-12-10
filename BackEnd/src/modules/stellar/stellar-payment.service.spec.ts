import { Account, Keypair, Networks } from 'stellar-sdk';
import { StellarPaymentService } from './stellar-payment.service';
import { StellarService } from './stellar.service';

describe('StellarPaymentService path payments', () => {
  const sourceKeypair = Keypair.random();
  const recipient = Keypair.random().publicKey();
  let horizon: {
    loadAccount: jest.Mock;
    strictSendPaths: jest.Mock;
    submitTransaction: jest.Mock;
  };
  let stellar: {
    getHorizon: jest.Mock;
    getBaseFeeInStroops: jest.Mock;
    getNetworkPassphrase: jest.Mock;
  };
  let config: { get: jest.Mock };
  let service: StellarPaymentService;

  beforeEach(() => {
    horizon = {
      loadAccount: jest
        .fn()
        .mockResolvedValue(new Account(sourceKeypair.publicKey(), '1')),
      strictSendPaths: jest.fn(),
      submitTransaction: jest.fn(),
    };
    stellar = {
      getHorizon: jest.fn().mockReturnValue(horizon),
      getBaseFeeInStroops: jest.fn().mockResolvedValue(100),
      getNetworkPassphrase: jest.fn().mockReturnValue(Networks.TESTNET),
    };
    config = {
      get: jest.fn((key: string, defaultValue?: unknown) => {
        const values: Record<string, unknown> = {
          SOROBAN_SECRET_KEY: sourceKeypair.secret(),
          PAYOUT_PATH_SLIPPAGE_BPS: 100,
        };
        return values[key] ?? defaultValue;
      }),
    };

    service = new StellarPaymentService(
      config as never,
      stellar as unknown as StellarService,
    );
  });

  it('quotes the best Horizon path for a preferred asset', async () => {
    horizon.strictSendPaths.mockResolvedValue({
      records: [{ destination_amount: '12.5000000', path: [] }],
    });

    const quote = await service.findPathQuote('XLM', 10, 'USDC');

    expect(horizon.strictSendPaths).toHaveBeenCalledWith(
      expect.objectContaining({ isNative: expect.any(Function) }),
      '10.0000000',
      [expect.anything()],
    );
    expect(quote).toEqual({
      sourceAsset: 'XLM',
      sourceAmount: '10.0000000',
      destinationAsset: 'USDC',
      destinationAmount: '12.5000000',
      path: [],
    });
  });

  it('returns null when Horizon finds no path', async () => {
    horizon.strictSendPaths.mockResolvedValue({ records: [] });

    await expect(service.findPathQuote('XLM', 10, 'USDC')).resolves.toBeNull();
  });

  it('pays the preferred asset with pathPaymentStrictSend and a slippage floor', async () => {
    horizon.strictSendPaths.mockResolvedValue({
      records: [{ destination_amount: '12.5000000', path: [] }],
    });
    horizon.submitTransaction.mockResolvedValue({
      hash: 'path-tx-hash',
      ledger: 42,
    });

    const result = await service.sendPaymentWithConversion({
      recipientAddress: recipient,
      amount: 10,
      asset: 'XLM',
      preferredAsset: 'USDC',
      slippageBps: 100,
    });

    const submittedTx = horizon.submitTransaction.mock.calls[0][0];
    const operation = submittedTx.operations[0];

    expect(operation.type).toBe('pathPaymentStrictSend');
    expect(operation.sendAmount).toBe('10.0000000');
    expect(operation.destMin).toBe('12.3750000');
    expect(result).toEqual({
      transactionHash: 'path-tx-hash',
      ledger: 42,
      deliveredAsset: 'USDC',
      deliveredAmount: 12.5,
      converted: true,
    });
  });

  it('falls back to the escrow asset when no path exists', async () => {
    horizon.strictSendPaths.mockResolvedValue({ records: [] });
    horizon.submitTransaction.mockResolvedValue({
      hash: 'direct-tx-hash',
      ledger: 7,
    });

    const result = await service.sendPaymentWithConversion({
      recipientAddress: recipient,
      amount: 10,
      asset: 'XLM',
      preferredAsset: 'USDC',
    });

    const operation = horizon.submitTransaction.mock.calls[0][0].operations[0];

    expect(operation.type).toBe('payment');
    expect(result.deliveredAsset).toBe('XLM');
    expect(result.deliveredAmount).toBe(10);
    expect(result.converted).toBe(false);
  });

  it('falls back to the escrow asset when the path payment fails', async () => {
    horizon.strictSendPaths.mockResolvedValue({
      records: [{ destination_amount: '12.5000000', path: [] }],
    });
    horizon.submitTransaction
      .mockRejectedValueOnce(new Error('path payment failed'))
      .mockResolvedValueOnce({ hash: 'fallback-tx-hash', ledger: 9 });

    const result = await service.sendPaymentWithConversion({
      recipientAddress: recipient,
      amount: 10,
      asset: 'XLM',
      preferredAsset: 'USDC',
    });

    expect(horizon.submitTransaction).toHaveBeenCalledTimes(2);
    expect(result).toEqual({
      transactionHash: 'fallback-tx-hash',
      ledger: 9,
      deliveredAsset: 'XLM',
      deliveredAmount: 10,
      converted: false,
    });
  });

  it('falls back when the path lookup itself fails', async () => {
    horizon.strictSendPaths.mockRejectedValue(new Error('horizon down'));
    horizon.submitTransaction.mockResolvedValue({
      hash: 'direct-tx-hash',
      ledger: 3,
    });

    const result = await service.sendPaymentWithConversion({
      recipientAddress: recipient,
      amount: 10,
      asset: 'XLM',
      preferredAsset: 'USDC',
    });

    expect(result.deliveredAsset).toBe('XLM');
    expect(result.converted).toBe(false);
  });
});
