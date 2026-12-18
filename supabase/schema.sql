-- ============================================================================
-- Marketing Artecola — instalación completa de la base (Supabase / Postgres)
-- Ejecutar UNA vez en un proyecto nuevo. Arranque: 1 de diciembre de 2026,
-- 12 artículos de merch en stock 0 (el conteo físico se registra como ingreso).
-- ============================================================================

-- ---------- Usuarios, administrador y seguridad ----------
create table public.admin_emails (email text primary key check (email = lower(email)));
insert into public.admin_emails values ('nick.torres@artecola.com.pe');
alter table public.admin_emails enable row level security;

create or replace function public.jwt_email() returns text language sql stable set search_path = '' as $$
  select lower(coalesce(auth.jwt() ->> 'email', ''))
$$;
create or replace function public.is_artecola() returns boolean language sql stable set search_path = '' as $$
  select public.jwt_email() like '%@artecola.com.pe'
$$;
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admin_emails a where a.email = public.jwt_email())
$$;
create policy "admin lee admins" on public.admin_emails for select to authenticated using (public.is_admin());

create or replace function public.enforce_artecola_domain() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if lower(coalesce(new.email,'')) not like '%@artecola.com.pe' then
    raise exception 'Solo se permiten correos @artecola.com.pe';
  end if;
  return new;
end $$;
create trigger enforce_artecola_domain before insert or update of email on auth.users
  for each row execute function public.enforce_artecola_domain();

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  business text not null default 'Artecola' check (business in ('B2B','B2C','Artecola')),
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "usuario lee su perfil" on public.profiles for select to authenticated using (id = auth.uid() or public.is_admin());
create policy "usuario edita su perfil" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid() and email = public.jwt_email());
create policy "admin edita perfiles" on public.profiles for update to authenticated using (public.is_admin()) with check (public.is_admin());

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
declare b text := coalesce(new.raw_user_meta_data ->> 'business', 'Artecola');
begin
  if b not in ('B2B','B2C','Artecola') then b := 'Artecola'; end if;
  insert into public.profiles (id, email, full_name, business)
  values (new.id, lower(new.email), left(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), 120), b)
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create table public.audit (
  id bigint generated always as identity primary key,
  entity text not null, entity_id text not null, actor text not null,
  detail text not null default '', created_at timestamptz not null default now()
);
alter table public.audit enable row level security;
create policy "admin lee auditoria" on public.audit for select to authenticated using (public.is_admin());
create policy "admin escribe auditoria" on public.audit for insert to authenticated with check (public.is_admin() and actor = public.jwt_email());

revoke execute on function public.enforce_artecola_domain() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- ---------- Merch: inventario y solicitudes ----------
create table public.merch_locations (
  id text primary key, name text not null, x numeric not null, y numeric not null,
  width numeric not null check (width >= 1), depth numeric not null check (depth >= 1), color text not null default '#74119e'
);
create table public.merch_people (
  id uuid primary key default gen_random_uuid(), name text not null unique,
  business text not null check (business in ('B2B','B2C','Artecola'))
);
create table public.merch_items (
  id uuid primary key default gen_random_uuid(),
  code text not null unique, name text not null, name_key text not null unique,
  category text not null, unit text not null check (unit in ('unidad','caja','paquete','juego')),
  minimum int not null default 0 check (minimum >= 0),
  location_id text references public.merch_locations(id),
  notes text not null default '', version int not null default 1,
  created_at timestamptz not null default now()
);
create table public.merch_movements (
  id text primary key, seq bigint generated always as identity unique,
  item_id uuid not null references public.merch_items(id),
  type text not null check (type in ('ENTRADA','SALIDA','DEVOLUCION','AJUSTE_POSITIVO','AJUSTE_NEGATIVO')),
  quantity int not null check (quantity > 0 and quantity <= 100000000),
  delta int not null, occurred_at timestamptz not null,
  person text not null default '', business text not null default 'Sin clasificar',
  reason text not null, notes text not null default '',
  actor text not null, actor_id uuid, created_at timestamptz not null default now(), source text not null default 'Plataforma'
);
create index on public.merch_movements (item_id);
create table public.merch_requests (
  id uuid primary key, seq bigint generated always as identity unique,
  item_id uuid not null references public.merch_items(id),
  user_id uuid not null references auth.users(id),
  requester_email text not null, requester_name text not null,
  business text not null check (business in ('B2B','B2C','Artecola')),
  quantity int not null check (quantity > 0), reason text not null check (length(reason) between 1 and 500),
  status text not null default 'PENDIENTE' check (status in ('PENDIENTE','ENTREGADA','RECHAZADA')),
  created_at timestamptz not null default now(),
  handled_at timestamptz, handled_by text, decision_note text, movement_id text references public.merch_movements(id)
);
create index on public.merch_requests (user_id);

alter table public.merch_locations enable row level security;
alter table public.merch_people enable row level security;
alter table public.merch_items enable row level security;
alter table public.merch_movements enable row level security;
alter table public.merch_requests enable row level security;
create policy "admin todo ubicaciones" on public.merch_locations for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin todo responsables" on public.merch_people for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin lee articulos" on public.merch_items for select to authenticated using (public.is_admin());
create policy "admin crea articulos" on public.merch_items for insert to authenticated with check (public.is_admin());
create policy "admin edita articulos" on public.merch_items for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin lee movimientos" on public.merch_movements for select to authenticated using (public.is_admin());
create policy "admin y solicitante leen solicitudes" on public.merch_requests for select to authenticated using (public.is_admin() or user_id = auth.uid());

create or replace function public.merch_stock(p_item uuid) returns int language sql stable set search_path = '' as $$
  select coalesce(sum(delta), 0)::int from public.merch_movements where item_id = p_item
$$;

create or replace function public.merch_catalog() returns table (id uuid, name text, unit text, category text, stock int, status text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_artecola() then raise exception 'Requiere cuenta Artecola'; end if;
  return query select i.id, i.name, i.unit, i.category, s.stock,
    case when s.stock = 0 then 'Agotado' when s.stock <= i.minimum then 'Por reponer' else 'Disponible' end
  from public.merch_items i cross join lateral (select public.merch_stock(i.id) as stock) s order by i.name;
end $$;

create or replace function public.merch_register_movement(p_id text, p_item uuid, p_type text, p_qty int, p_occurred timestamptz,
  p_person text, p_business text, p_reason text, p_notes text) returns text
language plpgsql security definer set search_path = '' as $$
declare d int; s int;
begin
  if not public.is_admin() then raise exception 'No tienes permiso de administración.'; end if;
  if exists (select 1 from public.merch_movements where id = p_id) then return 'duplicado'; end if;
  if p_type not in ('ENTRADA','SALIDA','DEVOLUCION','AJUSTE_POSITIVO','AJUSTE_NEGATIVO') or p_qty is null or p_qty < 1 or p_qty > 100000000
     or coalesce(trim(p_reason),'') = '' or coalesce(trim(p_person),'') = '' or length(coalesce(p_id,'')) < 16 then
    raise exception 'Completa artículo, cantidad positiva, responsable y motivo.'; end if;
  if p_business not in ('B2B','B2C','Artecola','Sin clasificar') or (p_type = 'SALIDA' and p_business = 'Sin clasificar') then
    raise exception 'Selecciona B2B, B2C o Artecola para la salida.'; end if;
  if p_occurred is null or p_occurred < '2020-01-01' or p_occurred > now() + interval '5 minutes' then
    raise exception 'La fecha debe ser válida y no estar en el futuro.'; end if;
  perform 1 from public.merch_items where id = p_item for update;
  if not found then raise exception 'Artículo no encontrado.'; end if;
  d := case when p_type in ('SALIDA','AJUSTE_NEGATIVO') then -p_qty else p_qty end;
  s := public.merch_stock(p_item);
  if s + d < 0 then raise exception 'Stock insuficiente. Disponible: %.', s; end if;
  insert into public.merch_movements (id, item_id, type, quantity, delta, occurred_at, person, business, reason, notes, actor, actor_id, source)
  values (p_id, p_item, p_type, p_qty, d, p_occurred, left(trim(p_person),200), p_business, left(trim(p_reason),500), left(coalesce(p_notes,''),1000), public.jwt_email(), auth.uid(), 'Plataforma')
  on conflict (id) do nothing;
  return 'ok';
end $$;

create or replace function public.merch_request_create(p_id uuid, p_item uuid, p_qty int, p_business text, p_reason text) returns bigint
language plpgsql security definer set search_path = '' as $$
declare r public.merch_requests; prof public.profiles; s int;
begin
  if not public.is_artecola() or auth.uid() is null then raise exception 'Inicia sesión con tu correo de Artecola para solicitar merch.'; end if;
  select * into r from public.merch_requests where id = p_id;
  if found then
    if r.user_id <> auth.uid() or r.item_id <> p_item or r.quantity <> p_qty then raise exception 'Esta referencia ya corresponde a otra solicitud.'; end if;
    return r.seq;
  end if;
  if p_qty is null or p_qty < 1 or p_business not in ('B2B','B2C','Artecola') or coalesce(trim(p_reason),'') = '' or length(p_reason) > 500 then
    raise exception 'Completa artículo, negocio, cantidad positiva y motivo.'; end if;
  if (select count(*) from public.merch_requests where user_id = auth.uid() and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'Alcanzaste el límite de 20 solicitudes por hora.'; end if;
  if not exists (select 1 from public.merch_items where id = p_item) then raise exception 'Artículo no encontrado.'; end if;
  s := public.merch_stock(p_item);
  if p_qty > s then raise exception 'La cantidad supera el stock disponible (%).', s; end if;
  select * into prof from public.profiles where id = auth.uid();
  insert into public.merch_requests (id, item_id, user_id, requester_email, requester_name, business, quantity, reason)
  values (p_id, p_item, auth.uid(), public.jwt_email(), coalesce(nullif(prof.full_name,''), public.jwt_email()), p_business, p_qty, trim(p_reason))
  returning seq into r.seq;
  return r.seq;
end $$;

create or replace function public.merch_request_decide(p_id uuid, p_action text, p_note text) returns text
language plpgsql security definer set search_path = '' as $$
declare r public.merch_requests; s int; mid text;
begin
  if not public.is_admin() then raise exception 'Acceso restringido.'; end if;
  if p_action not in ('fulfill','reject') or coalesce(trim(p_note),'') = '' or length(p_note) > 500 then
    raise exception 'Indica el motivo de rechazo o la referencia de entrega.'; end if;
  select * into r from public.merch_requests where id = p_id for update;
  if not found then raise exception 'Solicitud no encontrada.'; end if;
  if r.status <> 'PENDIENTE' then raise exception 'Esta solicitud ya fue atendida. Actualiza la bandeja.'; end if;
  if p_action = 'reject' then
    update public.merch_requests set status = 'RECHAZADA', handled_at = now(), handled_by = public.jwt_email(), decision_note = trim(p_note) where id = p_id;
    return 'rechazada';
  end if;
  perform 1 from public.merch_items where id = r.item_id for update;
  s := public.merch_stock(r.item_id);
  if s < r.quantity then raise exception 'No hay stock suficiente (%).', s; end if;
  mid := 'request:' || p_id::text;
  insert into public.merch_movements (id, item_id, type, quantity, delta, occurred_at, person, business, reason, notes, actor, actor_id, source)
  values (mid, r.item_id, 'SALIDA', r.quantity, -r.quantity, now(), r.requester_name, r.business, r.reason, trim(p_note), public.jwt_email(), auth.uid(), 'Solicitud SOL-' || lpad(r.seq::text, 5, '0'));
  update public.merch_requests set status = 'ENTREGADA', handled_at = now(), handled_by = public.jwt_email(), decision_note = trim(p_note), movement_id = mid where id = p_id;
  return 'entregada';
end $$;

revoke execute on function public.merch_catalog(), public.merch_register_movement(text,uuid,text,int,timestamptz,text,text,text,text),
  public.merch_request_create(uuid,uuid,int,text,text), public.merch_request_decide(uuid,text,text), public.merch_stock(uuid) from public, anon;
grant execute on function public.merch_catalog(), public.merch_register_movement(text,uuid,text,int,timestamptz,text,text,text,text),
  public.merch_request_create(uuid,uuid,int,text,text), public.merch_request_decide(uuid,text,text) to authenticated;

-- ---------- Material de apoyo y punto de venta ----------
create table public.materials (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(title) between 1 and 160),
  description text not null default '',
  category text not null check (category in ('Catálogo','Post RRSS','Video','Ficha técnica','Material POP','Presentación','Otro')),
  brand text not null default 'General' check (brand in ('Afix','WP PRO','Artecola','Pro Supply','General')),
  kind text not null check (kind in ('archivo','enlace')),
  file_path text, file_name text, mime text, size_bytes bigint,
  external_url text check (external_url is null or external_url ~* '^https://'),
  published boolean not null default true,
  created_at timestamptz not null default now(), created_by text not null default public.jwt_email(),
  check ((kind = 'archivo' and file_path is not null) or (kind = 'enlace' and external_url is not null))
);
alter table public.materials enable row level security;
create policy "artecola ve material publicado" on public.materials for select to authenticated using ((public.is_artecola() and published) or public.is_admin());
create policy "admin crea material" on public.materials for insert to authenticated with check (public.is_admin());
create policy "admin edita material" on public.materials for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin borra material" on public.materials for delete to authenticated using (public.is_admin());

insert into storage.buckets (id, name, public, file_size_limit) values ('material', 'material', false, 52428800) on conflict (id) do nothing;
create policy "artecola descarga material" on storage.objects for select to authenticated using (bucket_id = 'material' and (public.is_artecola() or public.is_admin()));
create policy "admin sube material" on storage.objects for insert to authenticated with check (bucket_id = 'material' and public.is_admin());
create policy "admin actualiza material" on storage.objects for update to authenticated using (bucket_id = 'material' and public.is_admin()) with check (bucket_id = 'material' and public.is_admin());
create policy "admin borra archivo de material" on storage.objects for delete to authenticated using (bucket_id = 'material' and public.is_admin());

-- ---------- Leads y ruleta ----------
create table public.campaigns (
  id uuid primary key default gen_random_uuid(),
  name text not null, place text not null default '',
  active boolean not null default true,
  max_spins_per_phone int not null default 1 check (max_spins_per_phone between 1 and 10),
  created_at timestamptz not null default now()
);
create table public.prizes (
  id uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.campaigns(id) on delete cascade,
  name text not null, weight int not null default 1 check (weight >= 0),
  stock int check (stock is null or stock >= 0),
  color text not null default '#74119e', sort int not null default 0, is_prize boolean not null default true
);
create table public.leads (
  id uuid primary key, seq bigint generated always as identity unique,
  campaign_id uuid not null references public.campaigns(id),
  first_name text not null, last_name text not null,
  phone text not null check (phone ~ '^9[0-9]{8}$'),
  email text check (email is null or email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  district text not null default '', interest text not null default '',
  promoter text not null default '',
  consent boolean not null check (consent),
  client_hash text not null default '', created_at timestamptz not null default now()
);
create index on public.leads (campaign_id, phone);
create table public.spins (
  id bigint generated always as identity primary key,
  lead_id uuid not null unique references public.leads(id),
  campaign_id uuid not null references public.campaigns(id),
  prize_id uuid references public.prizes(id), prize_name text not null, is_prize boolean not null,
  created_at timestamptz not null default now()
);
alter table public.campaigns enable row level security;
alter table public.prizes enable row level security;
alter table public.leads enable row level security;
alter table public.spins enable row level security;
create policy "admin todo campañas" on public.campaigns for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin todo premios" on public.prizes for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin lee leads" on public.leads for select to authenticated using (public.is_admin());
create policy "admin lee giros" on public.spins for select to authenticated using (public.is_admin());

create or replace function public.public_campaigns() returns jsonb language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'place', c.place,
    'slices', (select coalesce(jsonb_agg(jsonb_build_object('name', p.name, 'color', p.color, 'is_prize', p.is_prize) order by p.sort, p.name), '[]'::jsonb)
               from public.prizes p where p.campaign_id = c.id and (p.weight > 0 or not p.is_prize)))
    order by c.created_at desc), '[]'::jsonb)
  from public.campaigns c where c.active
$$;

create or replace function public.register_lead_and_spin(p_id uuid, p_campaign uuid, p_first text, p_last text, p_phone text,
  p_email text, p_district text, p_interest text, p_promoter text, p_consent boolean, p_website text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare c public.campaigns; ex public.spins; total int; pick numeric; acc int := 0; p record; chosen public.prizes; h text; v_phone text;
begin
  if coalesce(p_website,'') <> '' then raise exception 'Registro no válido.'; end if;
  select * into ex from public.spins where lead_id = p_id;
  if found then return jsonb_build_object('code', 'LEAD-' || lpad((select l.seq from public.leads l where l.id = p_id)::text, 5, '0'), 'prize', ex.prize_name, 'is_prize', ex.is_prize); end if;
  v_phone := regexp_replace(coalesce(p_phone,''), '\D', '', 'g');
  if v_phone ~ '^519[0-9]{8}$' then v_phone := substr(v_phone, 3); end if;
  if coalesce(trim(p_first),'') = '' or coalesce(trim(p_last),'') = '' or v_phone !~ '^9[0-9]{8}$' then
    raise exception 'Completa nombre, apellido y un celular de 9 dígitos que empiece con 9.'; end if;
  if p_consent is not true then raise exception 'Debes aceptar el tratamiento de datos para participar.'; end if;
  select * into c from public.campaigns where id = p_campaign and active for update;
  if not found then raise exception 'La campaña no está activa.'; end if;
  if (select count(*) from public.leads l where l.campaign_id = c.id and l.phone = v_phone) >= c.max_spins_per_phone then
    raise exception 'Este celular ya participó en esta campaña.'; end if;
  h := encode(extensions.digest('leads:' || coalesce(split_part(current_setting('request.headers', true)::json ->> 'x-forwarded-for', ',', 1), 'local'), 'sha256'), 'hex');
  if (select count(*) from public.leads l where l.client_hash = h and l.created_at > now() - interval '10 minutes') >= 40 then
    raise exception 'Demasiados registros seguidos. Espera unos minutos.'; end if;
  insert into public.leads (id, campaign_id, first_name, last_name, phone, email, district, interest, promoter, consent, client_hash)
  values (p_id, c.id, initcap(left(trim(p_first),80)), initcap(left(trim(p_last),80)), v_phone, nullif(lower(trim(coalesce(p_email,''))),''),
          left(trim(coalesce(p_district,'')),120), left(trim(coalesce(p_interest,'')),200), left(trim(coalesce(p_promoter,'')),120), true, h);
  select coalesce(sum(x.weight),0) into total from public.prizes x where x.campaign_id = c.id and x.weight > 0 and (x.stock is null or x.stock > 0);
  if total > 0 then
    pick := floor(random() * total);
    for p in select * from public.prizes x where x.campaign_id = c.id and x.weight > 0 and (x.stock is null or x.stock > 0) order by x.sort, x.id for update loop
      acc := acc + p.weight;
      if pick < acc then chosen := p; exit; end if;
    end loop;
  end if;
  if chosen.id is not null and chosen.stock is not null then
    update public.prizes set stock = stock - 1 where id = chosen.id and stock > 0;
  end if;
  insert into public.spins (lead_id, campaign_id, prize_id, prize_name, is_prize)
  values (p_id, c.id, chosen.id, coalesce(chosen.name, 'Gracias por participar'), coalesce(chosen.is_prize, false));
  return jsonb_build_object('code', 'LEAD-' || lpad((select l.seq from public.leads l where l.id = p_id)::text, 5, '0'),
    'prize', coalesce(chosen.name, 'Gracias por participar'), 'is_prize', coalesce(chosen.is_prize, false));
end $$;

revoke execute on function public.public_campaigns(), public.register_lead_and_spin(uuid,uuid,text,text,text,text,text,text,text,boolean,text) from public;
grant execute on function public.public_campaigns(), public.register_lead_and_spin(uuid,uuid,text,text,text,text,text,text,text,boolean,text) to anon, authenticated;

-- ---------- Datos de arranque (1 de diciembre de 2026) ----------
insert into public.merch_locations(id,name,x,y,width,depth,color) values
 ('A','Papelería',2,2,4,2,'#0c7c86'),('B','Textiles',2,7,4,2,'#7160aa'),('C','Merchandising',2,12,4,2,'#e49340'),
 ('D','Exhibición',14,2,4,2,'#4d7dba'),('E','Muestras',14,7,4,2,'#57977c'),('F','Reserva',14,12,4,2,'#8696a6');
insert into public.merch_people(name,business) values
 ('Daniel Alarcon','B2B'),('Kelly Serna','B2B'),('Jessica Matias','B2B'),('Erika Asmat','B2B'),('Nick Torres','B2C'),('Wilder Pizarro','B2B'),
 ('Yeison Vilchez','B2C'),('Luigi Vela','B2C'),('Evelyn Gonzales','B2C'),('DH','B2B'),('Fabio Marinho','B2C'),('Andreina','B2C'),('Barbara','B2C'),
 ('Cristina','B2C'),('Promotora 1','B2C'),('Promotora 2','B2C'),('Promotora 3','B2C'),('Promotora 4','B2C'),('Promotora 5','B2C');
insert into public.merch_items(code,name,name_key,category,unit,minimum,notes) values
 ('MKT-001','Lapiceros','lapiceros','Papelería','unidad',100,'Inventario desde el 1 de diciembre de 2026. Registra el conteo físico como ingreso.'),
 ('MKT-002','Llaveros','llaveros','Merchandising','unidad',100,'Inventario desde el 1 de diciembre de 2026. Registra el conteo físico como ingreso.'),
 ('MKT-003','Polos','polos','Textiles','unidad',50,'Inventario desde el 1 de diciembre de 2026. Registra el conteo físico como ingreso.'),
 ('MKT-004','Mochilas','mochilas','Textiles','unidad',10,'Inventario desde el 1 de diciembre de 2026. Registra el conteo físico como ingreso.'),
 ('MKT-005','Agendas','agendas','Papelería','unidad',20,'Inventario desde el 1 de diciembre de 2026. Registra el conteo físico como ingreso.'),
 ('MKT-006','Roll Screen U','roll screen u','Exhibición','unidad',1,'Inventario desde el 1 de diciembre de 2026. Registra el conteo físico como ingreso.'),
 ('MKT-007','Backing Afix','backing afix','Exhibición','unidad',1,'Inventario desde el 1 de diciembre de 2026. Registra el conteo físico como ingreso.'),
 ('MKT-008','Roll Screen Afix','roll screen afix','Exhibición','unidad',1,'Inventario desde el 1 de diciembre de 2026. Registra el conteo físico como ingreso.'),
 ('MKT-009','Roll Screen Artecola','roll screen artecola','Exhibición','unidad',1,'Inventario desde el 1 de diciembre de 2026. Registra el conteo físico como ingreso.'),
 ('MKT-010','Posit','posit','Papelería','unidad',50,'Inventario desde el 1 de diciembre de 2026. Registra el conteo físico como ingreso.'),
 ('MKT-011','Pesceras','pesceras','Exhibición','unidad',1,'Inventario desde el 1 de diciembre de 2026. Registra el conteo físico como ingreso.'),
 ('MKT-012','Muestras de melamina','muestras de melamina','Muestras','unidad',10,'Inventario desde el 1 de diciembre de 2026. Registra el conteo físico como ingreso.');
with c as (insert into public.campaigns(name,place,active,max_spins_per_phone) values ('Activación Afix PVC · Sodimac','Tiendas Sodimac Lima',false,1) returning id)
insert into public.prizes(campaign_id,name,color,weight,stock,is_prize,sort)
select c.id,v.name,v.color,v.weight,v.stock,v.is_prize,v.sort from c, (values
 ('Lapicero Afix','#74119e',5,0,true,0),('Afix 2 oz gris','#143852',2,0,true,1),('Afix 2 oz dorado','#e49340',2,0,true,2),
 ('Afix 2 oz azul','#4d7dba',2,0,true,3),('Sigue participando','#c93f3f',4,null,false,4)) as v(name,color,weight,stock,is_prize,sort);

-- ---------- ROI de proyectos (solo administradores) ----------
create table public.roi_projects (
  id uuid primary key default gen_random_uuid(),
  client text not null check (length(client) between 1 and 80),
  name text not null check (length(name) between 1 and 120),
  status text not null default 'Propuesta' check (status in ('Propuesta','Aprobado','En curso','Cerrado')),
  start_month text not null check (start_month ~ '^\d{4}-\d{2}$'),            -- mes 0 (inversión)
  mcl_pct numeric not null default 40 check (mcl_pct between 0 and 100),     -- % de MCL sobre ventas
  annual_rate numeric not null default 12 check (annual_rate between 0 and 100),
  investments jsonb not null default '[]'::jsonb check (jsonb_typeof(investments) = 'array'),  -- [{concept, amount, month}] sin IGV
  months jsonb not null default '[]'::jsonb check (jsonb_typeof(months) = 'array' and jsonb_array_length(months) <= 36), -- [{sales_plan, sales_real, mcl_override, opex}]
  notes text not null default '' check (length(notes) <= 1000),
  version int not null default 1,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.roi_projects enable row level security;
create policy "admin todo roi" on public.roi_projects for all to authenticated using (public.is_admin()) with check (public.is_admin());

insert into public.roi_projects (client, name, status, start_month, mcl_pct, investments, months, notes) values
 ('Sodimac', 'Mueble de cabeceras + acción web', 'Propuesta', '2026-12', 40,
  '[{"concept":"Mueble para las cabeceras","amount":10230,"month":0},{"concept":"Acción de Marketing productos web Sodimac","amount":5000,"month":0}]',
  '[{"sales_plan":28532,"sales_real":null,"mcl_override":null,"opex":null},{"sales_plan":11413,"sales_real":null,"mcl_override":null,"opex":null},{"sales_plan":11413,"sales_real":null,"mcl_override":null,"opex":null}]',
  'Primer empuje en el mes 1 y pedidos mensuales desde el mes 2. Montos sin IGV.'),
 ('Representaciones Martin', 'Proyecto piloto (por definir)', 'Propuesta', '2026-12', 40,
  '[{"concept":"","amount":0,"month":0}]',
  '[{"sales_plan":null,"sales_real":null,"mcl_override":null,"opex":null},{"sales_plan":null,"sales_real":null,"mcl_override":null,"opex":null},{"sales_plan":null,"sales_real":null,"mcl_override":null,"opex":null},{"sales_plan":null,"sales_real":null,"mcl_override":null,"opex":null},{"sales_plan":null,"sales_real":null,"mcl_override":null,"opex":null},{"sales_plan":null,"sales_real":null,"mcl_override":null,"opex":null}]',
  'Completar inversión y ventas incrementales esperadas.');

-- =====================================================================
-- Marketing 360 · reportes consolidados (vouchers semanales, clientes clave B2C)
-- Cada carga es una foto inmutable con cifras agregadas: nunca datos personales de clientes finales.
-- La carga la hace el reporte de los lunes (vouchers) y la importación de la hoja de cada cliente.
-- =====================================================================
create table if not exists public.report_snapshots(
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('vouchers_semanal','cliente_clave')),
  subject text not null,                 -- 'Afix PVC · Sodimac' / 'Representaciones Martin'
  period_start date,
  period_end date,
  data jsonb not null,
  source text not null default '',
  created_by text default public.jwt_email(),
  created_at timestamptz not null default now(),
  unique(kind,subject,period_end)        -- una foto por periodo; reintentos no duplican
);
create index if not exists report_snapshots_lookup on public.report_snapshots(kind,subject,period_end desc);
alter table public.report_snapshots enable row level security;
drop policy if exists report_snapshots_admin_read on public.report_snapshots;
create policy report_snapshots_admin_read on public.report_snapshots for select to authenticated using (public.is_admin());
drop policy if exists report_snapshots_admin_insert on public.report_snapshots;
create policy report_snapshots_admin_insert on public.report_snapshots for insert to authenticated with check (public.is_admin());
-- Sin update ni delete desde la plataforma: una foto equivocada solo se corrige con service role.
revoke update, delete on public.report_snapshots from anon, authenticated;

-- =====================================================================
-- Marketing 360 · agencia interna (pedidos de piezas y comunicados)
-- Piden: cuentas @artecola.com.pe. Producen: agentes de IA (tarea programada con service role).
-- Aprueba: solo administradores (Jefe de Marketing). Cada cambio de estado queda en agency_events.
-- =====================================================================
create table if not exists public.agency_requests(
  id uuid primary key,
  seq bigint generated always as identity unique,
  created_at timestamptz not null default now(),
  requester_id uuid not null references auth.users(id),
  requester_email text not null,
  requester_name text not null default '',
  area text not null,
  type text not null check (type in ('comunicado','pieza','redes','video','pop','presentacion')),
  brand text not null check (brand in ('Artecola (corporativo)','Afix','WP PRO')),
  title text not null check (char_length(title) between 3 and 120),
  detail text not null check (char_length(detail) <= 1500),
  fields jsonb not null default '{}'::jsonb,
  due_date date,
  priority text not null default 'Normal' check (priority in ('Baja','Normal','Alta','Urgente')),
  status text not null default 'Recibida' check (status in ('Recibida','Formalizada','Con el equipo IA','Por aprobar','Cambios solicitados','Entregada','Rechazada')),
  attachments text[] not null default '{}',
  coordinator_notes text,
  delivered_at timestamptz,
  updated_at timestamptz not null default now()
);
create table if not exists public.agency_events(
  id bigint generated always as identity primary key,
  request_id uuid not null references public.agency_requests(id) on delete cascade,
  at timestamptz not null default now(),
  who text not null,
  kind text not null check (kind in ('estado','comentario','nota')),
  text text not null check (char_length(text) <= 800)
);
create table if not exists public.agency_drafts(
  id bigint generated always as identity primary key,
  request_id uuid not null references public.agency_requests(id) on delete cascade,
  agent text not null check (agent in ('coordinador','lucia','bruno','vale','sofia')),
  round int not null default 1,
  title text not null,
  content text not null,
  created_at timestamptz not null default now(),
  unique(request_id,agent,round)          -- reintentos de la tarea no duplican borradores
);
create index if not exists agency_requests_requester on public.agency_requests(requester_id,seq desc);
create index if not exists agency_events_req on public.agency_events(request_id,at);
create index if not exists agency_drafts_req on public.agency_drafts(request_id,round);
alter table public.agency_requests enable row level security;
alter table public.agency_events enable row level security;
alter table public.agency_drafts enable row level security;

-- Lectura: el solicitante ve lo suyo; el administrador ve todo. Escritura solo por las funciones de abajo.
drop policy if exists agency_req_read on public.agency_requests;
create policy agency_req_read on public.agency_requests for select to authenticated using (public.is_admin() or (public.is_artecola() and requester_id = auth.uid()));
drop policy if exists agency_ev_read on public.agency_events;
create policy agency_ev_read on public.agency_events for select to authenticated using (public.is_admin() or exists(select 1 from public.agency_requests r where r.id = request_id and r.requester_id = auth.uid()));
-- Los borradores son internos: el solicitante solo ve la versión final, que se entrega al aprobar.
drop policy if exists agency_dr_read on public.agency_drafts;
create policy agency_dr_read on public.agency_drafts for select to authenticated using (public.is_admin() or exists(select 1 from public.agency_requests r where r.id = request_id and r.requester_id = auth.uid() and r.status = 'Entregada'));
revoke insert, update, delete on public.agency_requests, public.agency_events, public.agency_drafts from anon, authenticated;

create or replace function public.agency_request_create(p_id uuid,p_area text,p_type text,p_brand text,p_title text,p_detail text,p_fields jsonb,p_due date,p_priority text)
returns bigint language plpgsql security definer set search_path = '' as $$
declare v_seq bigint; v_name text;
begin
  if not public.is_artecola() then raise exception 'Necesitas una cuenta @artecola.com.pe confirmada.'; end if;
  select seq into v_seq from public.agency_requests where id = p_id and requester_id = auth.uid();
  if found then return v_seq; end if;                                   -- reintento: mismo pedido
  if (select count(*) from public.agency_requests where requester_id = auth.uid() and created_at > now() - interval '1 hour') >= 10
    then raise exception 'Llegaste al límite de 10 pedidos por hora.'; end if;
  if p_due is not null and p_due < (now() at time zone 'America/Lima')::date then raise exception 'La fecha no puede ser pasada.'; end if;
  if jsonb_typeof(coalesce(p_fields,'{}'::jsonb)) <> 'object' or length(p_fields::text) > 4000 then raise exception 'Datos del pedido no válidos.'; end if;
  select coalesce(nullif(full_name,''), email) into v_name from public.profiles where id = auth.uid();
  insert into public.agency_requests(id,requester_id,requester_email,requester_name,area,type,brand,title,detail,fields,due_date,priority)
    values(p_id,auth.uid(),public.jwt_email(),coalesce(v_name,public.jwt_email()),left(p_area,80),p_type,p_brand,trim(p_title),trim(p_detail),coalesce(p_fields,'{}'::jsonb),p_due,p_priority)
    returning seq into v_seq;
  insert into public.agency_events(request_id,who,kind,text) values(p_id,coalesce(v_name,public.jwt_email()),'estado','Pedido recibido');
  return v_seq;
end $$;

create or replace function public.agency_request_comment(p_id uuid,p_text text)
returns void language plpgsql security definer set search_path = '' as $$
declare r public.agency_requests;
begin
  select * into r from public.agency_requests where id = p_id;
  if not found or not (public.is_admin() or r.requester_id = auth.uid()) then raise exception 'Pedido no encontrado.'; end if;
  if r.status in ('Entregada','Rechazada') then raise exception 'El pedido ya está cerrado.'; end if;
  if char_length(trim(p_text)) not between 1 and 600 then raise exception 'El comentario debe tener entre 1 y 600 caracteres.'; end if;
  insert into public.agency_events(request_id,who,kind,text) values(p_id,coalesce((select nullif(full_name,'') from public.profiles where id = auth.uid()),public.jwt_email()),'comentario',trim(p_text));
end $$;

-- Solo el administrador decide. Transiciones válidas; con bloqueo de fila para evitar dobles decisiones.
create or replace function public.agency_request_decide(p_id uuid,p_action text,p_note text)
returns text language plpgsql security definer set search_path = '' as $$
declare r public.agency_requests; v_to text; v_msg text; v_note text := nullif(trim(coalesce(p_note,'')),'');
begin
  if not public.is_admin() then raise exception 'Solo el Jefe de Marketing aprueba pedidos.'; end if;
  select * into r from public.agency_requests where id = p_id for update;
  if not found then raise exception 'Pedido no encontrado.'; end if;
  if p_action = 'formalizar' and r.status = 'Recibida' then v_to := 'Formalizada'; v_msg := 'Enviado al equipo IA';
  elsif p_action = 'aprobar' and r.status = 'Por aprobar' then v_to := 'Entregada'; v_msg := 'Aprobado y entregado';
  elsif p_action = 'cambios' and r.status = 'Por aprobar' then
    if v_note is null then raise exception 'Indica qué debe cambiar el equipo.'; end if; v_to := 'Cambios solicitados'; v_msg := 'Cambios pedidos: '||left(v_note,700);
  elsif p_action = 'rechazar' and r.status not in ('Entregada','Rechazada') then
    if v_note is null then raise exception 'Indica el motivo del rechazo.'; end if; v_to := 'Rechazada'; v_msg := left(v_note,800);
  else raise exception 'Esta acción ya no aplica: el pedido está en «%».', r.status; end if;
  update public.agency_requests set status = v_to, updated_at = now(),
    coordinator_notes = case when p_action = 'formalizar' and v_note is not null then left(v_note,800) else coordinator_notes end,
    delivered_at = case when v_to = 'Entregada' then now() else delivered_at end
  where id = p_id;
  insert into public.agency_events(request_id,who,kind,text) values(p_id,'NickT.','estado',v_msg);
  return v_to;
end $$;
revoke all on function public.agency_request_create(uuid,text,text,text,text,text,jsonb,date,text), public.agency_request_comment(uuid,text), public.agency_request_decide(uuid,text,text) from public, anon;
grant execute on function public.agency_request_create(uuid,text,text,text,text,text,jsonb,date,text), public.agency_request_comment(uuid,text), public.agency_request_decide(uuid,text,text) to authenticated;
-- La tarea programada del equipo IA (service role) toma 'Formalizada' y 'Cambios solicitados', pasa a 'Con el equipo IA',
-- inserta en agency_drafts (ronda siguiente) y deja el pedido en 'Por aprobar' con un evento 'Borradores listos · ronda N'.
