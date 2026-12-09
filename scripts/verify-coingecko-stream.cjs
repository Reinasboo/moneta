require('@next/env').loadEnvConfig(process.cwd(),true);
const key=process.env.COINGECKO_API_KEY;if(!key)throw new Error('Market data key is missing.');
const socket=new WebSocket('wss://stream.coingecko.com/v1?x_cg_pro_api_key='+encodeURIComponent(key));
const identifier=JSON.stringify({channel:'CGSimplePrice'});let connected=false;let received=false;
const timer=setTimeout(()=>{console.log('Stream connection verified:',connected,'Price update received:',received);socket.close();},20000);
socket.onopen=()=>{connected=true;socket.send(JSON.stringify({command:'subscribe',identifier}));};
socket.onmessage=event=>{try{const value=JSON.parse(String(event.data));if(value.type==='confirm_subscription')socket.send(JSON.stringify({command:'message',identifier,data:JSON.stringify({coin_id:['bitcoin'],vs_currencies:['usd'],action:'set_tokens'})}));const row=value.message??value;if(row.c==='C1'&&row.i==='bitcoin'&&typeof row.p==='number'){received=true;console.log('Live CoinGecko Bitcoin price update verified.');clearTimeout(timer);socket.close();}}catch{}};
socket.onerror=()=>{clearTimeout(timer);console.log('Stream is unavailable for this connection.');process.exitCode=1;};
