import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") || "";

  const customers = await prisma.customer.findMany({
    where: q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { nameKana: { contains: q, mode: "insensitive" } },
            { phone: { contains: q, mode: "insensitive" } },
            { address: { contains: q, mode: "insensitive" } },
          ],
        }
      : {},
    orderBy: { name: "asc" },
    take: 50,
  });

  return NextResponse.json(customers);
}

export async function POST(request: NextRequest) {
  const body = await request.json();
  const { name, nameKana, phone, postalCode, address, email } = body;

  if (!name) {
    return NextResponse.json({ error: "氏名は必須です" }, { status: 400 });
  }

  const customer = await prisma.customer.create({
    data: { name, nameKana, phone, postalCode, address, email },
  });

  return NextResponse.json(customer, { status: 201 });
}
