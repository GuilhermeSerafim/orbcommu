create table orbcommu.inscricoes_planos (
  id bigint generated always as identity primary key,
  recebido_em timestamptz not null default now(),
  plano text not null check (plano in ('free', 'pro', 'premium')),
  canal text not null check (canal in ('email', 'whatsapp')),
  contato text not null,
  unique (plano, canal, contato)
);

revoke all on table orbcommu.inscricoes_planos from public, anon, authenticated;
revoke all on sequence orbcommu.inscricoes_planos_id_seq from public, anon, authenticated;

do $$
begin
  if exists (select from pg_roles where rolname = 'orbcommu_web') then
    grant insert (canal, contato, plano) on orbcommu.inscricoes_planos to orbcommu_web;
  end if;
end;
$$;
