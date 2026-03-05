import { PrismaClient, PackageStatus, SizeClass, ScanType } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import "dotenv/config";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

async function main() {
  // 顧客データ
  const customers = await Promise.all([
    prisma.customer.upsert({
      where: { id: "customer-1" },
      update: {},
      create: {
        id: "customer-1",
        name: "田中 太郎",
        nameKana: "タナカ タロウ",
        phone: "090-1234-5678",
        postalCode: "100-0001",
        address: "東京都千代田区千代田1-1",
        email: "tanaka@example.com",
      },
    }),
    prisma.customer.upsert({
      where: { id: "customer-2" },
      update: {},
      create: {
        id: "customer-2",
        name: "鈴木 花子",
        nameKana: "スズキ ハナコ",
        phone: "080-9876-5432",
        postalCode: "530-0001",
        address: "大阪府大阪市北区梅田1-1",
        email: "suzuki@example.com",
      },
    }),
    prisma.customer.upsert({
      where: { id: "customer-3" },
      update: {},
      create: {
        id: "customer-3",
        name: "佐藤 健",
        nameKana: "サトウ ケン",
        phone: "070-1111-2222",
        postalCode: "460-0001",
        address: "愛知県名古屋市中区丸の内1-1",
        email: "sato@example.com",
      },
    }),
  ]);

  // 荷物データ
  const packages = await Promise.all([
    prisma.package.upsert({
      where: { slipNumber: "2026030400000001" },
      update: {},
      create: {
        slipNumber: "2026030400000001",
        senderId: "customer-1",
        recipientId: "customer-2",
        status: PackageStatus.DELIVERED,
        weightKg: 2.5,
        sizeClass: SizeClass.SIZE_80,
        estimatedDeliveryDate: new Date("2026-03-04"),
        notes: "壊れ物注意",
      },
    }),
    prisma.package.upsert({
      where: { slipNumber: "2026030400000002" },
      update: {},
      create: {
        slipNumber: "2026030400000002",
        senderId: "customer-2",
        recipientId: "customer-3",
        status: PackageStatus.OUT_FOR_DELIVERY,
        weightKg: 1.2,
        sizeClass: SizeClass.SIZE_60,
        estimatedDeliveryDate: new Date("2026-03-04"),
      },
    }),
    prisma.package.upsert({
      where: { slipNumber: "2026030400000003" },
      update: {},
      create: {
        slipNumber: "2026030400000003",
        senderId: "customer-3",
        recipientId: "customer-1",
        status: PackageStatus.PICKUP_SCANNED,
        weightKg: 5.0,
        sizeClass: SizeClass.SIZE_100,
        estimatedDeliveryDate: new Date("2026-03-05"),
      },
    }),
  ]);

  // スキャン履歴
  await prisma.scanHistory.createMany({
    skipDuplicates: true,
    data: [
      {
        packageId: packages[0].id,
        scanType: ScanType.PICKUP,
        locationName: "東京営業所",
        scannedBy: "山田 配達員",
        scannedAt: new Date("2026-03-04T08:00:00Z"),
      },
      {
        packageId: packages[0].id,
        scanType: ScanType.DELIVERED,
        locationName: "大阪府大阪市北区梅田1-1",
        latitude: 34.7024,
        longitude: 135.4959,
        scannedBy: "山田 配達員",
        scannedAt: new Date("2026-03-04T14:30:00Z"),
      },
      {
        packageId: packages[1].id,
        scanType: ScanType.PICKUP,
        locationName: "大阪営業所",
        scannedBy: "川田 配達員",
        scannedAt: new Date("2026-03-04T09:00:00Z"),
      },
      {
        packageId: packages[1].id,
        scanType: ScanType.OUT_FOR_DELIVERY,
        locationName: "名古屋配送センター",
        scannedBy: "川田 配達員",
        scannedAt: new Date("2026-03-04T12:00:00Z"),
      },
      {
        packageId: packages[2].id,
        scanType: ScanType.PICKUP,
        locationName: "名古屋営業所",
        scannedBy: "木村 配達員",
        scannedAt: new Date("2026-03-04T10:00:00Z"),
      },
    ],
  });

  console.log("Seed data inserted successfully");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
