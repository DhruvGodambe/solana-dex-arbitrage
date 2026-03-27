use anchor_lang::prelude::*;
use anchor_spl::token::Token;
use raydium_amm_cpi::SwapBaseOut;

#[derive(Accounts, Clone)]
pub struct ProxySwapBaseOut<'info> {
    /// CHECK: Safe
    pub amm_program: AccountInfo<'info>,
    /// CHECK: Safe. amm Account
    #[account(mut)]
    pub amm: UncheckedAccount<'info>,
    /// CHECK: Safe. Amm authority Account
    #[account()]
    pub amm_authority: UncheckedAccount<'info>,
    /// CHECK: Safe. amm open_orders Account
    #[account(mut)]
    pub amm_open_orders: UncheckedAccount<'info>,
    /// CHECK: Safe. amm_coin_vault Amm Account to swap FROM or To,
    #[account(mut)]
    pub amm_coin_vault: UncheckedAccount<'info>,
    /// CHECK: Safe. amm_pc_vault Amm Account to swap FROM or To,
    #[account(mut)]
    pub amm_pc_vault: UncheckedAccount<'info>,
    /// CHECK: Safe. OpenBook program id
    pub market_program: UncheckedAccount<'info>,
    /// CHECK: Safe. OpenBook market Account. OpenBook program is the owner.
    #[account(mut)]
    pub market: UncheckedAccount<'info>,
    /// CHECK: Safe. bids Account
    #[account(mut)]
    pub market_bids: UncheckedAccount<'info>,
    /// CHECK: Safe. asks Account
    #[account(mut)]
    pub market_asks: UncheckedAccount<'info>,
    /// CHECK: Safe. event_q Account
    #[account(mut)]
    pub market_event_queue: UncheckedAccount<'info>,
    /// CHECK: Safe. coin_vault Account
    #[account(mut)]
    pub market_coin_vault: UncheckedAccount<'info>,
    /// CHECK: Safe. pc_vault Account
    #[account(mut)]
    pub market_pc_vault: UncheckedAccount<'info>,
    /// CHECK: Safe. vault_signer Account
    #[account(mut)]
    pub market_vault_signer: UncheckedAccount<'info>,
    /// CHECK: Safe. user source token Account. user Account to swap from.
    #[account(mut)]
    pub user_token_source: UncheckedAccount<'info>,
    /// CHECK: Safe. user destination token Account. user Account to swap to.
    #[account(mut)]
    pub user_token_destination: UncheckedAccount<'info>,
    /// CHECK: Safe. user owner Account
    #[account(mut)]
    pub user_source_owner: Signer<'info>,
    /// CHECK: Safe. The spl token program
    pub token_program: Program<'info, Token>,
}

/// swap_base_out instruction
pub fn amm_swap_base_out<'info>(
    amm_program: AccountInfo<'info>,
    amm: UncheckedAccount<'info>,
    amm_authority: UncheckedAccount<'info>,
    amm_open_orders: UncheckedAccount<'info>,
    amm_coin_vault: UncheckedAccount<'info>,
    amm_pc_vault: UncheckedAccount<'info>,
    market_program: UncheckedAccount<'info>,
    market: UncheckedAccount<'info>,
    market_bids: UncheckedAccount<'info>,
    market_asks: UncheckedAccount<'info>,
    market_event_queue: UncheckedAccount<'info>,
    market_coin_vault: UncheckedAccount<'info>,
    market_pc_vault: UncheckedAccount<'info>,
    market_vault_signer: UncheckedAccount<'info>,
    user_token_source: UncheckedAccount<'info>,
    user_token_destination: UncheckedAccount<'info>,
    user_source_owner: Signer<'info>,
    token_program: Program<'info, Token>,
    max_amount_in: u64,
    amount_out: u64,
) -> Result<()> {
    let cpi_accounts = SwapBaseOut {
        amm: amm,
        amm_authority: amm_authority,
        amm_open_orders: amm_open_orders,
        amm_coin_vault: amm_coin_vault,
        amm_pc_vault: amm_pc_vault,
        market_program: market_program,
        market: market,
        market_bids: market_bids,
        market_asks: market_asks,
        market_event_queue: market_event_queue,
        market_coin_vault: market_coin_vault,
        market_pc_vault: market_pc_vault,
        market_vault_signer: market_vault_signer,
        user_token_source: user_token_source,
        user_token_destination: user_token_destination,
        user_source_owner: user_source_owner,
        token_program: token_program,
    };
    let cpi_program = amm_program.to_account_info();
    let cpi_context = CpiContext::new(cpi_program, cpi_accounts);

    raydium_amm_cpi::swap_base_out(cpi_context, max_amount_in, amount_out)
}