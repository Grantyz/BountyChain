#![cfg(test)]

use soroban_sdk::token::{StellarAssetClient, TokenClient};
use soroban_sdk::{symbol_short, testutils::Address as _, vec, Address, BytesN, Env, Symbol};

extern crate bounty_chain;
use bounty_chain::{BountyChainContract, BountyChainContractClient};

struct Fixture<'a> {
    client: BountyChainContractClient<'a>,
    token_client: TokenClient<'a>,
    quest_id: Symbol,
    submitter: Address,
}

/// Registers a quest, funds its escrow in full, then submits and approves a
/// proof so a reward claim is ready to run.
fn setup(env: &Env, reward: i128) -> Fixture<'_> {
    env.mock_all_auths();

    let contract_id = env.register_contract(None, BountyChainContract);
    let client = BountyChainContractClient::new(env, &contract_id);

    let admin = Address::generate(env);
    let token_contract_obj = env.register_stellar_asset_contract_v2(admin.clone());
    let token_contract = token_contract_obj.address();
    let token_admin_client = StellarAssetClient::new(env, &token_contract);
    let token_client = TokenClient::new(env, &token_contract);

    let creator = Address::generate(env);
    let verifier = Address::generate(env);
    let submitter = Address::generate(env);
    let quest_id = symbol_short!("SPLIT");

    client.register_quest(
        &quest_id,
        &creator,
        &token_contract,
        &reward,
        &verifier,
        &10000,
    );

    token_admin_client.mint(&creator, &reward);
    client.deposit_escrow(&quest_id, &creator, &token_contract, &reward);

    let proof = BytesN::from_array(env, &[1u8; 32]);
    client.submit_proof(&quest_id, &submitter, &proof);
    client.approve_submission(&quest_id, &submitter, &verifier);

    Fixture {
        client,
        token_client,
        quest_id,
        submitter,
    }
}

#[test]
fn test_split_pays_all_co_authors_from_one_escrow() {
    let env = Env::default();
    let f = setup(&env, 100);
    let co_author = Address::generate(&env);

    let recipients = vec![
        &env,
        (f.submitter.clone(), 50i128),
        (co_author.clone(), 50i128),
    ];

    f.client
        .claim_reward_split(&f.quest_id, &f.submitter, &recipients);

    assert_eq!(f.token_client.balance(&f.submitter), 50);
    assert_eq!(f.token_client.balance(&co_author), 50);
    // The whole escrow was paid out in the single split transaction.
    assert_eq!(f.client.get_escrow_balance(&f.quest_id), 0);
}

#[test]
fn test_split_supports_custom_shares() {
    let env = Env::default();
    let f = setup(&env, 100);
    let second = Address::generate(&env);
    let third = Address::generate(&env);

    let recipients = vec![
        &env,
        (f.submitter.clone(), 70i128),
        (second.clone(), 20i128),
        (third.clone(), 10i128),
    ];

    f.client
        .claim_reward_split(&f.quest_id, &f.submitter, &recipients);

    assert_eq!(f.token_client.balance(&f.submitter), 70);
    assert_eq!(f.token_client.balance(&second), 20);
    assert_eq!(f.token_client.balance(&third), 10);
}

#[test]
fn test_split_rejects_shares_that_do_not_add_up_to_the_reward() {
    let env = Env::default();
    let f = setup(&env, 100);
    let co_author = Address::generate(&env);

    let under = vec![
        &env,
        (f.submitter.clone(), 50i128),
        (co_author.clone(), 40i128),
    ];

    assert!(f
        .client
        .try_claim_reward_split(&f.quest_id, &f.submitter, &under)
        .is_err());
    assert_eq!(f.token_client.balance(&f.submitter), 0);
    assert_eq!(f.token_client.balance(&co_author), 0);
    assert_eq!(f.client.get_escrow_balance(&f.quest_id), 100);

    let over = vec![
        &env,
        (f.submitter.clone(), 60i128),
        (co_author.clone(), 60i128),
    ];

    assert!(f
        .client
        .try_claim_reward_split(&f.quest_id, &f.submitter, &over)
        .is_err());
}

#[test]
fn test_split_rejects_non_positive_shares_and_empty_lists() {
    let env = Env::default();
    let f = setup(&env, 100);
    let co_author = Address::generate(&env);

    let zero_share = vec![
        &env,
        (f.submitter.clone(), 100i128),
        (co_author.clone(), 0i128),
    ];
    assert!(f
        .client
        .try_claim_reward_split(&f.quest_id, &f.submitter, &zero_share)
        .is_err());

    let empty = vec![&env];
    assert!(f
        .client
        .try_claim_reward_split(&f.quest_id, &f.submitter, &empty)
        .is_err());

    assert_eq!(f.token_client.balance(&f.submitter), 0);
}

#[test]
fn test_split_cannot_be_claimed_twice() {
    let env = Env::default();
    let f = setup(&env, 100);
    let co_author = Address::generate(&env);

    let recipients = vec![
        &env,
        (f.submitter.clone(), 50i128),
        (co_author.clone(), 50i128),
    ];

    f.client
        .claim_reward_split(&f.quest_id, &f.submitter, &recipients);

    assert!(f
        .client
        .try_claim_reward_split(&f.quest_id, &f.submitter, &recipients)
        .is_err());
    assert_eq!(f.token_client.balance(&f.submitter), 50);
    assert_eq!(f.token_client.balance(&co_author), 50);
}
