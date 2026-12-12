import bcrypt from "bcryptjs";
import { createId } from "@paralleldrive/cuid2";
import { eq } from "drizzle-orm";
import { db, users, financialReports } from "./index";

async function main() {
  console.log("🌱 Seeding finance-app...");

  const email = "admin@kodingkeliling.com";
  const hashedPassword = await bcrypt.hash("Password123%", 10);

  const existing = await db.query.users.findFirst({
    where: eq(users.email, email),
  });

  let adminId: string;
  if (existing) {
    adminId = existing.id;
    await db
      .update(users)
      .set({
        password: hashedPassword,
        name: "Admin Koding Keliling",
        role: "ADMIN",
      })
      .where(eq(users.id, existing.id));
    console.log(`  ✓ Admin diperbarui: ${email}`);
  } else {
    adminId = createId();
    await db.insert(users).values({
      id: adminId,
      email,
      name: "Admin Koding Keliling",
      password: hashedPassword,
      role: "ADMIN",
    });
    console.log(`  ✓ Admin dibuat: ${email}`);
  }

  const sample = await db.query.financialReports.findFirst({ where: eq(financialReports.userId, adminId) });
  if (!sample) await db.insert(financialReports).values([
    { id: createId(), title: "Pendapatan layanan", type: "INCOME", amount: 15000000, date: new Date(), status: "APPROVED", category: "LAIN_LAIN", userId: adminId },
    { id: createId(), title: "Biaya operasional", type: "EXPENSE", amount: 4500000, date: new Date(), status: "APPROVED", category: "OPERASIONAL", userId: adminId },
  ]);

  console.log(
    "  ✓ Kategori: GAJI_TUNJANGAN, OPERASIONAL, MARKETING, INFRASTRUKTUR, PAJAK, INVESTASI, LAIN_LAIN",
  );
  console.log("✅ Seeding selesai!");
  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
