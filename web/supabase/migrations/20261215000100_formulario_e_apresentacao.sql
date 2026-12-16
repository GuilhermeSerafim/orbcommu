create table orbcommu.formularios (
  comunidade text primary key,
  campos jsonb not null check (jsonb_typeof(campos) = 'object')
);
revoke all on orbcommu.formularios from public, anon, authenticated;

-- As respostas acompanham a retenção do pedido. Os registros anteriores ficam sem perfil.
alter table orbcommu.pedidos add column perfil jsonb check (jsonb_typeof(perfil) = 'object');

alter table orbcommu.divulgacoes
  add column descricao text check (length(descricao) <= 400),
  add column data_evento date,
  add column capa bytea check (octet_length(capa) <= 512000);

do $$
begin
  if exists (select from pg_roles where rolname = 'orbcommu_web') then
    grant select, insert, update (campos) on orbcommu.formularios to orbcommu_web;
    grant select (perfil), insert (perfil) on orbcommu.pedidos to orbcommu_web;
    grant select (descricao, data_evento, capa), insert (descricao, data_evento, capa),
      update (descricao, data_evento, capa) on orbcommu.divulgacoes to orbcommu_web;
  end if;
end;
$$;
