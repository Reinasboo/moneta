import {test} from 'node:test';
import assert from 'node:assert/strict';
import {platformRequest,normalizeResearch} from '../src/lib/coingecko-platform';
import {reconstructTransfers} from '../src/lib/wallet-ingestion';
import {sumDecimalStrings} from '../src/lib/financial-intelligence';
import {csvRows,financialReportPdf} from '../src/lib/report-export';
import type {WalletTransfer} from '../src/lib/coingecko-wallet';
import {normalizeHeliusActivity} from '../src/lib/helius-activity';
import {verifyCoinGeckoWebhook} from '../src/lib/coingecko-webhook';
import {createHmac} from 'node:crypto';

test('research uses documented market, holder and token-trade paths',()=>{
 assert.equal(platformRequest('rwa').endpoint,'/rwas/markets');
 assert.equal(platformRequest('public-treasuries',{assetId:'bitcoin'}).endpoint,'/companies/public_treasury/bitcoin');
 assert.equal(platformRequest('holders',{address:'TokenAddress'}).endpoint,'/onchain/networks/solana/tokens/TokenAddress/top_holders');
 const trades=platformRequest('pool-trades',{network:'solana',address:'PoolAddress',perPage:100});
 assert.equal(trades.endpoint,'/onchain/networks/solana/pools/PoolAddress/trades');
 assert.equal(trades.query.per_page,'100');
 assert.equal(platformRequest('pool-ohlcv',{network:'solana',address:'PoolAddress',timeframe:'hour'}).endpoint,'/onchain/networks/solana/pools/PoolAddress/ohlcv/hour');
 assert.equal(platformRequest('token-trades',{network:'solana',address:'TokenAddress'}).endpoint,'/onchain/networks/solana/tokens/TokenAddress/trades');
 assert.equal(platformRequest('token-trades',{network:'solana',address:'TokenAddress',perPage:300}).query.per_page,'300');
 assert.equal(platformRequest('token-trades',{network:'solana',address:'TokenAddress',cursor:'opaque-cursor'}).query.cursor,'opaque-cursor');
 assert.equal(platformRequest('token-ohlcv',{network:'solana',address:'TokenAddress',timeframe:'hour'}).endpoint,'/onchain/networks/solana/tokens/TokenAddress/ohlcv/hour');
 assert.throws(()=>platformRequest('token-trades',{network:'solana',address:'TokenAddress',perPage:301}));
 assert.throws(()=>platformRequest('token-trades',{network:'solana',address:'TokenAddress',cursor:'\ninvalid'}));
 assert.throws(()=>platformRequest('token-ohlcv',{network:'solana',address:'TokenAddress',cursor:'opaque-cursor'}));
 assert.throws(()=>platformRequest('coin-details',{assetId:'../key'}));
 assert.throws(()=>platformRequest('coin-markets',{perPage:NaN}));
 assert.throws(()=>platformRequest('coin-search',{query:''}));
});
test('research unwraps JSON API attributes and trending records',()=>{
 assert.equal(normalizeResearch({data:[{id:'solana_pool',attributes:{name:'SOL / USDC',reserve_in_usd:'12345',volume_usd:{h24:'100'}}}]})[0].values['volume usd · h24'],'100');
 assert.equal(normalizeResearch({coins:[{item:{id:'solana',name:'Solana',market_cap_rank:5}}]})[0].id,'solana');
 const trending=normalizeResearch({coins:[{item:{id:'solana',name:'Solana',thumb:'https://assets.example/solana.png',small:'https://assets.example/solana-small.png',market_cap_rank:5}}]})[0];
 assert.equal(trending.image,'https://assets.example/solana.png');
 assert.equal(trending.values.thumb,undefined);
 assert.equal(normalizeResearch({coins:[{item:{id:'unsafe',name:'Unsafe',thumb:'http://assets.example/token.png'}}]})[0].image,undefined);
});
test('only evidence of both owned addresses makes an internal transfer',()=>{
 const transfer={id:'tx:0',transactionHash:'tx',blockTimestamp:'2026-12-09T00:00:00Z',direction:'out',tokenAddress:'USDC',amount:'2000',fromAddress:'treasury',toAddress:'operations'} as WalletTransfer;
 const wallet={id:'wallet1',workspace_id:'company',address:'treasury'};
 assert.equal(reconstructTransfers([transfer],wallet,new Set(['treasury','operations']))[0].classification,'internal_transfer');
 assert.equal(reconstructTransfers([transfer],wallet,new Set(['treasury']))[0].classification,'unclassified');
 assert.equal(sumDecimalStrings(['8000','2000']),'10000');
 assert.equal(sumDecimalStrings(['0.000000001','1e-9']),'0.000000002');
 assert.equal(sumDecimalStrings(['unknown']),null);
});
test('report exports escape CSV formulas and produce a real PDF',async()=>{
 assert.ok(csvRows([['=HYPERLINK("bad")','safe']]).startsWith('"\'=HYPERLINK'));
 const pdf=await financialReportPdf('Synthetic test',['Imported value: USD 10000']);
 assert.equal(Buffer.from(pdf).subarray(0,5).toString(),'%PDF-');
});
test('native SOL transfer and fee are distinct, and failed transactions retain only fees',()=>{
 const tx={signature:'sig',timestamp:1796774400,fee:5000,feePayer:'wallet',transactionError:null,nativeTransfers:[{fromUserAccount:'wallet',toUserAccount:'operations',amount:2000000000}]};
 const wallet={id:'id',workspace_id:'workspace',address:'wallet'};
 const events=normalizeHeliusActivity([tx],wallet,new Set(['wallet','operations']));
 assert.equal(events.length,2);assert.equal(events[0].quantity,'0.000005');assert.equal(events[1].quantity,'2');assert.equal(events[1].classification,'internal_transfer');
 assert.equal(normalizeHeliusActivity([{...tx,transactionError:{code:1}}],wallet,new Set()).length,1);
});
test('webhooks verify the raw body and reject replayed or changed payloads',()=>{
 const now=Date.now();const stamp=String(Math.floor(now/1000));const raw='{"type":"cg.coin.info.updated"}';const secret='synthetic-secret';
 const signature=createHmac('sha256',secret).update(`${stamp}:evt:${raw}`).digest('hex');
 const headers=new Headers({'x-cg-timestamp':stamp,'x-cg-event-id':'evt','x-cg-signature':signature});
 assert.equal(verifyCoinGeckoWebhook(raw,headers,secret,now),true);
 assert.equal(verifyCoinGeckoWebhook(raw+' ',headers,secret,now),false);
 assert.equal(verifyCoinGeckoWebhook(raw,headers,secret,now+600000),false);
});
