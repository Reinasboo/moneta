import { NextResponse } from "next/server";
import { authorizeMonetaRequest } from "@/lib/auth/authorize-request";
import { isSolanaPublicKey } from "@/lib/solana";
export async function GET(request: Request) {
 const auth = await authorizeMonetaRequest(request);
 if (!auth.authorized) return NextResponse.json({error:auth.error},{status:auth.status});
 const {data,error}=await auth.supabase.from("followed_research").select("id,pool,question,created_at").eq("user_id",auth.userId).order("created_at",{ascending:false}).limit(50);
 return NextResponse.json(error?{error:"Saved research could not load."}:{data},{status:error?503:200,headers:{"Cache-Control":"private, no-store"}});
}
export async function POST(request: Request) {
 const auth=await authorizeMonetaRequest(request);
 if(!auth.authorized) return NextResponse.json({error:auth.error},{status:auth.status});
 const body=await request.json().catch(()=>null);
 if(!isSolanaPublicKey(body?.pool??"") || typeof body?.question!=="string" || !body.question.trim() || body.question.length>300) return NextResponse.json({error:"Choose a valid research question."},{status:400});
 const {error}=await auth.supabase.from("followed_research").upsert({user_id:auth.userId,pool:body.pool,question:body.question.trim()},{onConflict:"user_id,pool",ignoreDuplicates:true});
 return NextResponse.json(error?{error:"This question could not be followed."}:{ok:true},{status:error?503:200});
}
export async function DELETE(request:Request){
 const auth=await authorizeMonetaRequest(request);if(!auth.authorized)return NextResponse.json({error:auth.error},{status:auth.status});
 const pool=new URL(request.url).searchParams.get("pool")??"";
 const {error}=await auth.supabase.from("followed_research").delete().eq("user_id",auth.userId).eq("pool",pool);
 return NextResponse.json(error?{error:"Could not unfollow."}:{ok:true},{status:error?503:200});
}
