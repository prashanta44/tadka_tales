import { requireStaffPage } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { PageHeader, Panel } from "@/components/admin/ui";
import { ConfirmButton } from "@/components/admin/form-bits";
import { GroupForm, OptionRow } from "./forms";
import { deleteGroup, deleteOption } from "./actions";

export const metadata = { title: "Customisations" };

export default async function CustomisationsPage() {
  await requireStaffPage("admin");
  const db = await createClient();
  const { data } = await db
    .from("modifier_groups")
    .select("*, modifier_options(*), product_modifier_groups(count)")
    .order("sort_order")
    .order("sort_order", { referencedTable: "modifier_options" });

  return (
    <>
      <PageHeader title="Customisations" description="Option groups like spice level, portion size and add-ons. Link them to dishes on each product page." />
      <div className="space-y-4">
        {(data ?? []).map((g) => {
          const used = (g.product_modifier_groups as { count: number }[])[0]?.count ?? 0;
          return (
            <Panel
              key={g.id}
              title={g.name}
              actions={
                <div className="flex items-center gap-2 text-sm text-neutral-600">
                  Used by {used} {used === 1 ? "dish" : "dishes"}
                  <ConfirmButton action={deleteGroup} fields={{ id: g.id }} label="Delete group" confirm={`Delete “${g.name}” and its options? It will be removed from ${used} dishes.`} />
                </div>
              }
            >
              <GroupForm initial={g} />
              <div className="mt-4 space-y-2 border-t border-neutral-200 pt-4">
                {(g.modifier_options as { id: string; name: string; price_paise: number; is_available: boolean; sort_order: number }[]).map((o) => (
                  <div key={o.id} className="flex items-end gap-2">
                    <div className="flex-1">
                      <OptionRow groupId={g.id} initial={o} />
                    </div>
                    <ConfirmButton action={deleteOption} fields={{ id: o.id }} label="Remove" confirm={`Remove “${o.name}”?`} />
                  </div>
                ))}
                <OptionRow groupId={g.id} />
              </div>
            </Panel>
          );
        })}
        <Panel title="Add an option group">
          <GroupForm />
        </Panel>
      </div>
    </>
  );
}
