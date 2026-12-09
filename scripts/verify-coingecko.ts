import { loadEnvConfig } from '@next/env';
import { coingeckoCapabilities, getPlatformCapability } from '../src/lib/coingecko-platform';
import { CoinGeckoError } from '../src/lib/coingecko';
import fs from 'node:fs';
loadEnvConfig(process.cwd(), true);
async function main() {
  const ids = process.argv.slice(2);
  const poolData=await getPlatformCapability('onchain-pools') as {data:Array<{attributes:{address:string}}>};
  const rwaData=await getPlatformCapability('rwa-list') as Array<{id:string}>;
  const derivativeData=await getPlatformCapability('derivative-exchanges') as Array<{id:string}>;
  const categoryData=await getPlatformCapability('onchain-categories') as {data:Array<{id:string}>};
  const results:unknown[]=[];
  for (const item of coingeckoCapabilities.filter(item => !ids.length || ids.includes(item.id))) {
    try {
      const data = await getPlatformCapability(item.id, { network: 'solana', assetId: ['rwa-details','rwa-history','rwa-tickers'].includes(item.id) ? rwaData[0].id : item.family === 'NFTs' ? 'bored-ape-yacht-club' : 'bitcoin', exchangeId: item.id==='derivative-details'?derivativeData[0].id:'binance', address: item.id.startsWith('pool-')&&item.id!=='pool-search'&&item.id!=='pool-screen'?poolData.data[0].attributes.address:'So11111111111111111111111111111111111111112', query: 'solana', date: '01-12-2026', entityId: 'strategy', categoryId:categoryData.data[0].id });
      results.push({id:item.id,endpoint:item.endpoint,status:'verified',sample:Array.isArray(data)?data.slice(0,1):data});
      console.log(JSON.stringify({ id: item.id, endpoint: item.endpoint, status: 'verified', shape: Array.isArray(data) ? 'array' : Object.keys(data as object).join(',') }));
    } catch (error) {
      results.push({id:item.id,endpoint:item.endpoint,status:error instanceof CoinGeckoError?error.status:'validation'});
      console.log(JSON.stringify({ id: item.id, endpoint: item.endpoint, status: error instanceof CoinGeckoError ? error.status : 'validation', message: error instanceof CoinGeckoError ? error.providerMessage : error instanceof Error ? error.message : 'unknown' }));
    }
  }
  fs.mkdirSync('docs/evidence',{recursive:true});
  fs.writeFileSync('docs/evidence/coingecko-verification.json',JSON.stringify({verifiedAt:new Date().toISOString(),network:'solana',results},null,2));
}
void main();
