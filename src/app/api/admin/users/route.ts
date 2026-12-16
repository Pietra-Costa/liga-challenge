import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { requireApiProfile } from '@/server/api-auth';

const userSchema = z.object({ name: z.string().min(2).max(120), email: z.string().email(), password: z.string().min(10), role: z.enum(['admin','seller']), baseId: z.string().nullable() });
function adminClient() {
  const url=process.env.NEXT_PUBLIC_SUPABASE_URL; const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if(!url||!key) return null;
  return createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
}

export async function GET() {
  const session=await requireApiProfile('admin'); if(session.response) return session.response;
  const admin=adminClient(); if(!admin) return NextResponse.json({error:'Configure SUPABASE_SERVICE_ROLE_KEY no servidor para gerenciar usuários.'},{status:503});
  const [{data:profiles,error:profileError},{data:authUsers,error:userError}]=await Promise.all([
    admin.from('profiles').select('id,name,role,base_id,active,created_at').order('created_at',{ascending:false}),
    admin.auth.admin.listUsers({page:1,perPage:200}),
  ]);
  if(profileError||userError) return NextResponse.json({error:'Não foi possível carregar os usuários.'},{status:500});
  const emailById=new Map(authUsers.users.map((user)=>[user.id,user.email]));
  return NextResponse.json((profiles??[]).map((profile)=>({...profile,email:emailById.get(profile.id)??''})));
}

export async function POST(request:Request) {
  const session=await requireApiProfile('admin'); if(session.response) return session.response;
  const body=userSchema.safeParse(await request.json().catch(()=>null));
  if(!body.success) return NextResponse.json({error:'Informe nome, e-mail, senha com 10 caracteres ou mais e perfil.'},{status:400});
  const admin=adminClient(); if(!admin) return NextResponse.json({error:'Configure SUPABASE_SERVICE_ROLE_KEY no servidor para criar usuários.'},{status:503});
  const {data:created,error:createError}=await admin.auth.admin.createUser({email:body.data.email,password:body.data.password,email_confirm:true,user_metadata:{name:body.data.name}});
  if(createError||!created.user) return NextResponse.json({error:createError?.message??'Não foi possível criar o usuário.'},{status:400});
  const {error:profileError}=await admin.from('profiles').insert({id:created.user.id,name:body.data.name,role:body.data.role,base_id:body.data.role==='seller'?body.data.baseId:null,active:true});
  if(profileError) { await admin.auth.admin.deleteUser(created.user.id); return NextResponse.json({error:'Não foi possível criar o perfil. A conta de autenticação foi removida.'},{status:500}); }
  return NextResponse.json({id:created.user.id,email:created.user.email,name:body.data.name,role:body.data.role,base_id:body.data.baseId,active:true},{status:201});
}

export async function PATCH(request:Request) {
  const session=await requireApiProfile('admin'); if(session.response) return session.response;
  const body=z.object({id:z.string().uuid(),role:z.enum(['admin','seller']),baseId:z.string().nullable(),active:z.boolean()}).safeParse(await request.json().catch(()=>null));
  if(!body.success) return NextResponse.json({error:'Alteração de perfil inválida.'},{status:400});
  const admin=adminClient(); if(!admin) return NextResponse.json({error:'Configure SUPABASE_SERVICE_ROLE_KEY no servidor.'},{status:503});
  if(body.data.id===session.user.id && (!body.data.active || body.data.role!=='admin')) return NextResponse.json({error:'Não é possível remover seu próprio acesso de administrador.'},{status:422});
  const {data,error}=await admin.from('profiles').update({role:body.data.role,base_id:body.data.role==='seller'?body.data.baseId:null,active:body.data.active}).eq('id',body.data.id).select('id,name,role,base_id,active').maybeSingle();
  if(error||!data) return NextResponse.json({error:'Não foi possível atualizar o perfil.'},{status:500});
  return NextResponse.json(data);
}
