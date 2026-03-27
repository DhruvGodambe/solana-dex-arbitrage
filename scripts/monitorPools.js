import { PublicKey, Connection } from '@solana/web3.js';
import { initSdk } from './config.js';

import pkg from '@coral-xyz/anchor';
const { BN } = pkg;

import DLMM from '@meteora-ag/dlmm';
// const arb = require('./arb'); // Uncomment this when arb is implemented

const amount_in = new BN(1000000000); // 1 SOL in lamports

export const fetchRaydiumPoolInfo = async () => {
  const raydium = await initSdk();
  const pool1 = '7JuwJuNU88gurFnyWeiyGKbFmExMWcmRZntn9imEzdny'; // SOL-USDC CPMM pool

  const res = await raydium.cpmm.getRpcPoolInfos([pool1]);
  const pool1Info = res[pool1];

  const price = parseFloat(pool1Info.poolPrice.toString()) / 1;
  console.log('SOL-USDC Raydium price:', price);
  return price;
};

export const fetchDLMMPoolInfo = async () => {
  const connection = (await initSdk()).connection;

  const POOL_ADDRESS = new PublicKey("BGm1tav58oGcsQJehL9WXBFXF7D27vZsKefj4xJKD5Y");
  const eventAuthority = new PublicKey("D1ZN9Wj1fRSUQfCjhvnu1hqDMT7hzjzBBpi12nVniYD6");
  const dlmmProgram = new PublicKey("LBUZKhRxPF3XUpBCjp4YzTKgLccjZhTSDM9YuVaPwxo");

  const dlmmPool = await DLMM.default.create(new Connection(connection.rpcEndpoint), POOL_ADDRESS);

  const swapYtoX = true;
  const binArrays = await dlmmPool.getBinArrayForSwap(swapYtoX);
  const swapQuote = await dlmmPool.swapQuote(amount_in, swapYtoX, new BN(5), binArrays);

  const price = parseFloat(swapQuote.minOutAmount.toString()) / 1e6;
  console.log("SOL-USDC Meteora Price: ", price);
  return price;
};

const runPriceCheck = async () => {
  console.log("\n🔄 Checking prices @", new Date().toLocaleTimeString());

  let rayPrice, dlmmPrice;
  try {
    rayPrice = await fetchRaydiumPoolInfo();
  } catch (err) {
    console.error('Error fetching Raydium pool info:', err);
  }

  try {
    dlmmPrice = await fetchDLMMPoolInfo();
  } catch (err) {
    console.error('Error fetching DLMM pool info:', err);
  }

  if (rayPrice && dlmmPrice && Math.abs(rayPrice - dlmmPrice) > 0.5) {
    console.log(`⚠️ Price mismatch detected! Raydium: $${rayPrice}, DLMM: $${dlmmPrice}`);
    try {
      await arb(); // Uncomment after arb is defined
      console.log('✅ Arbitrage executed successfully');
    } catch (arbErr) {
      console.error('Arbitrage execution failed:', arbErr);
    }
  }
};

// Run once immediately
runPriceCheck();

// Run every 10 seconds
setInterval(runPriceCheck, 10000);
