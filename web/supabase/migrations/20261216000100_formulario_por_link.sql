-- A configuração por comunidade passa a representar exclusivamente o link permanente.
alter table orbcommu.formularios
  add column titulo text check (length(titulo) between 1 and 100),
  add column descricao text check (length(descricao) <= 400),
  add column capa bytea check (octet_length(capa) <= 512000),
  add column cor text check (cor ~ '^#[0-9a-f]{6}$');

alter table orbcommu.divulgacoes
  add column campos jsonb check (jsonb_typeof(campos) = 'object');

-- Congela as regras que cada edição usava antes da separação, inclusive sem configuração salva.
update orbcommu.divulgacoes d set campos = coalesce(
  (select f.campos from orbcommu.formularios f where f.comunidade = d.comunidade),
  case when d.comunidade = 'meet-up-tech-sp' then
    '{"linkedin":"obrigatorio","situacoes":"obrigatorio","atuacao":"opcional","instagram":"opcional","motivacao":"oculto"}'::jsonb
  else
    '{"linkedin":"oculto","situacoes":"oculto","atuacao":"oculto","instagram":"oculto","motivacao":"opcional"}'::jsonb
  end
)
where d.campos is null;

alter table orbcommu.divulgacoes alter column campos set not null;

do $$
begin
  if exists (select from pg_roles where rolname = 'orbcommu_web') then
    grant select (campos), insert (campos), update (campos) on orbcommu.divulgacoes to orbcommu_web;
    grant select (titulo, descricao, capa, cor), insert (titulo, descricao, capa, cor),
      update (titulo, descricao, capa, cor) on orbcommu.formularios to orbcommu_web;
  end if;
end;
$$;
