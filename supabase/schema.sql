create table materials(name text not null, grade text, supplier text);
create unique index on materials(lower(name));
create table purchases(material_id uuid not null, date date not null, kg numeric not null check(kg>0), amount numeric not null check(amount>=0), extra numeric not null default 0 check(extra>=0));
create table components(name text not null, spec text not null default '', unique(name,spec));
create table valves(name text not null, size text not null, code text not null unique, machine_hours numeric check(machine_hours>=0));
create table component_materials(component_id uuid not null, material_id uuid not null, input_g numeric not null check(input_g>0), finished_g numeric not null check(finished_g>=0), scrap_g numeric not null default 0 check(scrap_g>=0), scrap_rate numeric not null default 0 check(scrap_rate>=0), check(finished_g+scrap_g<=input_g), unique(component_id,material_id));
create table bom(valve_id uuid not null, component_id uuid not null, qty numeric not null check(qty>0), unique(valve_id,component_id));
create table production(date date not null, machine text not null, component_id uuid not null, start_time time not null, end_time time not null, break_min numeric not null default 0, qty int not null check(qty>=0), rejected int not null default 0 check(rejected between 0 and qty),
  hours numeric generated always as (((extract(epoch from (end_time-start_time))::numeric+86400)%86400)/3600 - break_min/60) stored check(hours>=0));
create table assembly(date date not null, valve_id uuid not null, qty int not null check(qty>=0), rejected int not null default 0 check(rejected between 0 and qty));
create table expenses(month text not null unique, electricity numeric not null, labour numeric not null, maintenance numeric not null, rent numeric not null, depreciation numeric not null, other numeric not null default 0);
create table scrap(date date not null, material_id uuid not null, component_id uuid, grams numeric not null check(grams>0), rate numeric not null, status text not null, received numeric);
create table packaging(valve_id uuid not null unique, bag_cost numeric not null, box_cost numeric not null, per_box int not null check(per_box>0), carton_cost numeric not null, boxes_per_carton int not null check(boxes_per_carton>0));
create table transport(date date not null, destination text not null, company text, cost numeric not null check(cost>=0), qty int not null check(qty>0));
create table costings(valve_id uuid not null, month text not null, snapshot jsonb not null);
create table audit_logs(id bigint generated always as identity primary key, owner_id uuid default auth.uid(), table_name text, action text, old_row jsonb, new_row jsonb, at timestamptz default now());
alter table audit_logs enable row level security;
create policy own on audit_logs for select using(owner_id=auth.uid());
create function audit() returns trigger language plpgsql security definer set search_path=public as $$
begin insert into audit_logs(table_name,action,old_row,new_row) values(tg_table_name,tg_op,to_jsonb(old),to_jsonb(new)); return coalesce(new,old); end $$;
do $$ declare t text; begin
 foreach t in array array['materials','purchases','components','valves','component_materials','bom','production','assembly','expenses','scrap','packaging','transport','costings'] loop
  execute format('alter table %I add id uuid primary key default gen_random_uuid(), add owner_id uuid not null default auth.uid(), add created_at timestamptz not null default now()',t);
  execute format('alter table %I enable row level security',t);
  if t='costings' then
   execute 'create policy r on costings for select using(owner_id=auth.uid())';
   execute 'create policy w on costings for insert with check(owner_id=auth.uid())';
  else
   execute format('create policy own on %I using(owner_id=auth.uid()) with check(owner_id=auth.uid())',t);
   execute format('create trigger audit after update or delete on %I for each row execute function audit()',t);
  end if;
 end loop; end $$;
alter table purchases add foreign key(material_id) references materials;
alter table component_materials add foreign key(component_id) references components, add foreign key(material_id) references materials;
alter table bom add foreign key(valve_id) references valves, add foreign key(component_id) references components;
alter table production add foreign key(component_id) references components;
alter table assembly add foreign key(valve_id) references valves;
alter table scrap add foreign key(material_id) references materials, add foreign key(component_id) references components;
alter table packaging add foreign key(valve_id) references valves;
alter table costings add foreign key(valve_id) references valves;
