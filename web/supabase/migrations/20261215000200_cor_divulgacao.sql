-- A ausência de cor mantém a identidade original da comunidade.
alter table orbcommu.divulgacoes
  add column cor text check (cor ~ '^#[0-9a-f]{6}$');

do $$
begin
  if exists (select from pg_roles where rolname = 'orbcommu_web') then
    grant select (cor), insert (cor), update (cor) on orbcommu.divulgacoes to orbcommu_web;
  end if;
end;
$$;
