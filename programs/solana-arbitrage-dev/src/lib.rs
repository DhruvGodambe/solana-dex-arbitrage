use anchor_lang::prelude::*;
use anchor_spl::token::Token;

use anchor_spl::token_interface::{Mint, TokenAccount, TokenInterface};
use raydium_cpmm_cpi::{
    program::RaydiumCpmm,
    states::{AmmConfig, ObservationState, PoolState},
};

pub mod instructions;
use instructions::*;

declare_id!("3qFFQZg7htFMbtgRGyU6FfQPREvtFXCUwmmu1Dv4nuDy");

#[program]
pub mod solana_arbitrage_dev {
    use super::*;

    // Raydium Input Swap
    pub fn proxy_swap_base_input(
        ctx: Context<ProxySwapBaseInput>,
        amount_in: u64,
        minimum_amount_out: u64,
    ) -> Result<()> {
        instructions::raydium_cpmm::proxy_swap_base_input(ctx, amount_in, minimum_amount_out)
    }

    // Raydium Output Swap
    pub fn proxy_swap_base_output(
        ctx: Context<ProxySwapBaseOutput>,
        max_amount_in: u64,
        amount_out: u64,
    ) -> Result<()> {
        instructions::raydium_cpmm::proxy_swap_base_output(ctx, max_amount_in, amount_out)
    }

    pub fn orca_swap(
        ctx: Context<ProxySwap>,
        amount: u64,
        other_amount_threshold: u64,
        sqrt_price_limit: u128,
        amount_specified_is_input: bool,
        a_to_b: bool
    ) -> Result<()> {
        return instructions::orca_whirpool::proxy_swap::handler(
        ctx,
        amount,
        other_amount_threshold,
        sqrt_price_limit,
        amount_specified_is_input,
        a_to_b,
        );
    }


    pub fn arbitrage<'a,'b,'c,'info>(
        ctx: Context<'a, 'b, 'c, 'info, Arbitrage<'info>>,
        amount_in: u64,
        min_amount_out: u64,
        raydium_base: bool
    ) -> Result<()> {

        if raydium_base {
            //call Dex 1 with token_in
            // swap token_in to token_out
            proxy_swap_base_input2(
                ctx.accounts.payer.clone(),
                ctx.accounts.raydium_auth.clone(),
                ctx.accounts.raydium_amm_config.clone(),
                ctx.accounts.raydium_pool_state.clone(),
                ctx.accounts.raydium_input_token_account.clone(),
                ctx.accounts.raydium_output_token_account.clone(),
                ctx.accounts.raydium_input_vault.clone(),
                ctx.accounts.raydium_output_vault.clone(),
                ctx.accounts.raydium_input_token_program.clone(),
                ctx.accounts.raydium_output_token_program.clone(),
                ctx.accounts.raydium_input_token_mint.clone(),
                ctx.accounts.raydium_output_token_mint.clone(),
                ctx.accounts.raydium_observation_state.clone(),
                ctx.accounts.cp_swap_program.clone(),
                amount_in,
                min_amount_out
            )?;
        } else {
            //call Dex 1 with token_in
            // swap token_in to token_out
            proxy_swap_base_output2(
                ctx.accounts.payer.clone(),
                ctx.accounts.raydium_auth.clone(),
                ctx.accounts.raydium_amm_config.clone(),
                ctx.accounts.raydium_pool_state.clone(),
                ctx.accounts.raydium_input_token_account.clone(),
                ctx.accounts.raydium_output_token_account.clone(),
                ctx.accounts.raydium_input_vault.clone(),
                ctx.accounts.raydium_output_vault.clone(),
                ctx.accounts.raydium_input_token_program.clone(),
                ctx.accounts.raydium_output_token_program.clone(),
                ctx.accounts.raydium_input_token_mint.clone(),
                ctx.accounts.raydium_output_token_mint.clone(),
                ctx.accounts.raydium_observation_state.clone(),
                ctx.accounts.cp_swap_program.clone(),
                amount_in,
                min_amount_out
            )?;
        }

        //call Dex 1 with token_out as input
        // swap token_out to token_in
        // let mut dlmm_accounts = DlmmSwap {
        //     lb_pair: ctx.accounts.meteora_lb_pair.clone(),
        //     bin_array_bitmap_extension: ctx.accounts.meteora_bin_extension.clone(),
        //     reserve_x: ctx.accounts.meteora_reserve_x.clone(),
        //     reserve_y: ctx.accounts.meteora_reserve_y.clone(),
        //     user_token_in: ctx.accounts.output_token_ata.clone(),
        //     user_token_out: ctx.accounts.input_token_ata.clone(),
        //     token_x_mint: ctx.accounts.meteora_token_x_mint.clone(),
        //     token_y_mint: ctx.accounts.meteora_token_y_mint.clone(),
        //     oracle: ctx.accounts.meteora_oracle.clone(),
        //     host_fee_in: ctx.accounts.meteora_host_fee_in.clone(),
        //     user: ctx.accounts.payer.clone(),
        //     token_x_program: ctx.accounts.meteora_token_x_program.clone(),
        //     token_y_program: ctx.accounts.meteora_token_y_program.clone(),
        //     event_authority: ctx.accounts.meteora_event_authority.clone(),
        //     dlmm_program: ctx.accounts.dlmm_program.clone(),
        // };

        // let cpi_ctx = Context {
        //     program_id: ctx.program_id,
        //     accounts: &mut dlmm_accounts,
        //     bumps: Default::default(),
        //     remaining_accounts: ctx.remaining_accounts,
        // };
        // handle_dlmm_swap(cpi_ctx, min_amount_out, 0)?;


        Ok(())
    }

    pub fn arbitrage_amm<'a,'b,'c,'info>(
        ctx: Context<'a, 'b, 'c, 'info, ArbitrageAmm<'info>>,
        amount_in: u64,
        min_amount_out: u64,
        raydium_base: bool
    ) -> Result<()> {

        amm_swap_base_out(
            ctx.accounts.amm_program.clone(),
            ctx.accounts.amm.clone(),
            ctx.accounts.amm_authority.clone(),
            ctx.accounts.amm_open_orders.clone(),
            ctx.accounts.amm_coin_vault.clone(),
            ctx.accounts.amm_pc_vault.clone(),
            ctx.accounts.market_program.clone(),
            ctx.accounts.market.clone(),
            ctx.accounts.market_bids.clone(),
            ctx.accounts.market_asks.clone(),
            ctx.accounts.market_event_queue.clone(),
            ctx.accounts.market_coin_vault.clone(),
            ctx.accounts.market_pc_vault.clone(),
            ctx.accounts.market_vault_signer.clone(),
            ctx.accounts.input_token_ata.clone(),
            ctx.accounts.output_token_ata.clone(),
            ctx.accounts.payer.clone(),
            ctx.accounts.token_program.clone(),
            amount_in,
            min_amount_out
        )?;

        //call Dex 1 with token_out as input
        // swap token_out to token_in
        // let mut dlmm_accounts = DlmmSwap {
        //     lb_pair: ctx.accounts.meteora_lb_pair.clone(),
        //     bin_array_bitmap_extension: ctx.accounts.meteora_bin_extension.clone(),
        //     reserve_x: ctx.accounts.meteora_reserve_x.clone(),
        //     reserve_y: ctx.accounts.meteora_reserve_y.clone(),
        //     user_token_in: ctx.accounts.output_token_ata.clone(),
        //     user_token_out: ctx.accounts.input_token_ata.clone(),
        //     token_x_mint: ctx.accounts.meteora_token_x_mint.clone(),
        //     token_y_mint: ctx.accounts.meteora_token_y_mint.clone(),
        //     oracle: ctx.accounts.meteora_oracle.clone(),
        //     host_fee_in: ctx.accounts.meteora_host_fee_in.clone(),
        //     user: ctx.accounts.payer.clone(),
        //     token_x_program: ctx.accounts.meteora_token_x_program.clone(),
        //     token_y_program: ctx.accounts.meteora_token_y_program.clone(),
        //     event_authority: ctx.accounts.meteora_event_authority.clone(),
        //     dlmm_program: ctx.accounts.dlmm_program.clone(),
        // };

        // let cpi_ctx = Context {
        //     program_id: ctx.program_id,
        //     accounts: &mut dlmm_accounts,
        //     bumps: Default::default(),
        //     remaining_accounts: ctx.remaining_accounts,
        // };
        // handle_dlmm_swap(cpi_ctx, min_amount_out, 0)?;


        Ok(())
    }
}

#[derive(Accounts)]
pub struct Arbitrage<'info> {
    /// The accounts for raydium
    pub cp_swap_program: Program<'info, RaydiumCpmm>,

    /// The account that will pay for the swap
    #[account(mut)]
    pub payer: Signer<'info>,

    /// CHECK: The authority of the Raydium pool
    #[account(
      seeds = [
        raydium_cpmm_cpi::AUTH_SEED.as_bytes(),
      ],
      seeds::program = cp_swap_program.key(),
      bump,
    )]
    pub raydium_auth: UncheckedAccount<'info>,

    /// The AMM config for Raydium
    #[account(address = raydium_pool_state.load()?.amm_config)]
    pub raydium_amm_config: Box<Account<'info, AmmConfig>>,

    /// The state of the Raydium pool
    #[account(mut)]
    pub raydium_pool_state: AccountLoader<'info, PoolState>,

    /// The program account for the most recent oracle observation
    #[account(mut, address = raydium_pool_state.load()?.observation_key)]
    pub raydium_observation_state: AccountLoader<'info, ObservationState>,

    /// The input token account for Raydium
    #[account(mut)]
    pub raydium_input_token_account: Box<InterfaceAccount<'info, TokenAccount>>,

    /// The output token account for Raydium
    #[account(mut)]
    pub raydium_output_token_account: Box<InterfaceAccount<'info, TokenAccount>>,

    #[account(mut)]
    pub raydium_input_token_mint: Box<InterfaceAccount<'info, Mint>>,

    #[account(mut)]
    pub raydium_output_token_mint: Box<InterfaceAccount<'info, Mint>>,
    
    // general accounts
    /// The input vault for Raydium
    #[account(mut)]
    pub raydium_input_vault: Box<InterfaceAccount<'info, TokenAccount>>,

    /// The output vault for Raydium
    #[account(mut)]
    pub raydium_output_vault: Box<InterfaceAccount<'info, TokenAccount>>,

    #[account(mut)]
    /// CHECK: User token account to sell token
    pub input_token_ata: UncheckedAccount<'info>,
    #[account(mut)]
    /// CHECK: User token account to buy token
    pub output_token_ata: UncheckedAccount<'info>,

    /// SPL program for input token transfers
    pub raydium_input_token_program: Interface<'info, TokenInterface>,

    /// SPL program for output token transfers
    pub raydium_output_token_program: Interface<'info, TokenInterface>,


    /// The accounts for Meteora
    #[account(mut)]
    /// CHECK: The pool account
    pub meteora_lb_pair: UncheckedAccount<'info>,

    /// CHECK: Bin array extension account of the pool
    pub meteora_bin_extension: Option<UncheckedAccount<'info>>,

    #[account(mut)]
    /// CHECK: Reserve account of token X
    pub meteora_reserve_x: UncheckedAccount<'info>,
    #[account(mut)]
    /// CHECK: Reserve account of token Y
    pub meteora_reserve_y: UncheckedAccount<'info>,

    /// CHECK: Mint account of token X
    pub meteora_token_x_mint: UncheckedAccount<'info>,
    /// CHECK: Mint account of token Y
    pub meteora_token_y_mint: UncheckedAccount<'info>,

    #[account(mut)]
    /// CHECK: Oracle account of the pool
    pub meteora_oracle: UncheckedAccount<'info>,

    #[account(mut)]
    /// CHECK: Referral fee account
    pub meteora_host_fee_in: Option<UncheckedAccount<'info>>,

    /// CHECK: DLMM program event authority for event CPI
    pub meteora_event_authority: UncheckedAccount<'info>,

    /// CHECK: Token program of mint X
    pub meteora_token_x_program: UncheckedAccount<'info>,
    /// CHECK: Token program of mint Y
    pub meteora_token_y_program: UncheckedAccount<'info>,
    // Bin arrays need to be passed using remaining accounts
}

#[derive(Accounts, Clone)]
pub struct ArbitrageAmm<'info> {
    /// CHECK: Safe. user owner Account
    #[account(mut)]
    pub payer: Signer<'info>,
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
    /// CHECK: Safe. The spl token program
    pub token_program: Program<'info, Token>,


    #[account(mut)]
    /// CHECK: User token account to sell token
    pub input_token_ata: UncheckedAccount<'info>,
    #[account(mut)]
    /// CHECK: User token account to buy token
    pub output_token_ata: UncheckedAccount<'info>,


    /// The accounts for Meteora
    #[account(mut)]
    /// CHECK: The pool account
    pub meteora_lb_pair: UncheckedAccount<'info>,

    /// CHECK: Bin array extension account of the pool
    pub meteora_bin_extension: Option<UncheckedAccount<'info>>,

    #[account(mut)]
    /// CHECK: Reserve account of token X
    pub meteora_reserve_x: UncheckedAccount<'info>,
    #[account(mut)]
    /// CHECK: Reserve account of token Y
    pub meteora_reserve_y: UncheckedAccount<'info>,

    /// CHECK: Mint account of token X
    pub meteora_token_x_mint: UncheckedAccount<'info>,
    /// CHECK: Mint account of token Y
    pub meteora_token_y_mint: UncheckedAccount<'info>,

    #[account(mut)]
    /// CHECK: Oracle account of the pool
    pub meteora_oracle: UncheckedAccount<'info>,

    #[account(mut)]
    /// CHECK: Referral fee account
    pub meteora_host_fee_in: Option<UncheckedAccount<'info>>,

    /// CHECK: DLMM program event authority for event CPI
    pub meteora_event_authority: UncheckedAccount<'info>,

    /// CHECK: Token program of mint X
    pub meteora_token_x_program: UncheckedAccount<'info>,
    /// CHECK: Token program of mint Y
    pub meteora_token_y_program: UncheckedAccount<'info>,
    // Bin arrays need to be passed using remaining accounts
}