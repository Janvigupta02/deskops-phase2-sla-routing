import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database with sample data...');

  // Create sample tenant
  const tenantId = 'sample-tenant-001';

  // Create sample property
  const property = await prisma.property.upsert({
    where: { id: 'sample-property-001' },
    update: {},
    create: {
      id: 'sample-property-001',
      name: 'Greenfield Plaza',
      tenantId,
    },
  });

  console.log('✅ Created property:', property.name);

  // Create sample holidays (labelled as sample)
  const holidays = [
    {
      date: new Date('2026-12-25'),
      name: 'Christmas Day',
      description: 'Public holiday - Christmas',
      propertyId: property.id,
      tenantId,
      isSample: true,
    },
    {
      date: new Date('2026-12-21'),
      name: 'Sample Holiday',
      description: 'Sample holiday for testing',
      propertyId: property.id,
      tenantId,
      isSample: true,
    },
    {
      date: new Date('2027-01-01'),
      name: "New Year's Day",
      description: 'Public holiday - New Year',
      propertyId: property.id,
      tenantId,
      isSample: true,
    },
    {
      date: new Date('2026-12-24'),
      name: 'Christmas Eve',
      description: 'Half day holiday',
      propertyId: property.id,
      tenantId,
      isSample: true,
    },
  ];

  for (const holiday of holidays) {
    const created = await prisma.holiday.upsert({
      where: {
        date_propertyId_tenantId: {
          date: holiday.date,
          propertyId: holiday.propertyId,
          tenantId: holiday.tenantId,
        },
      },
      update: {},
      create: holiday,
    });
    console.log(`✅ Created holiday: ${created.name} (${created.date.toISOString().slice(0, 10)})`);
  }

  // Create sample SLA policies
  const slaPolicies = [
    {
      propertyId: property.id,
      category: 'maintenance',
      priority: 'urgent',
      firstResponseMinutes: 30,
      resolutionMinutes: 240, // 4 hours
      businessHoursStart: '09:00',
      businessHoursEnd: '17:00',
      tenantId,
    },
    {
      propertyId: property.id,
      category: 'maintenance',
      priority: 'high',
      firstResponseMinutes: 120,
      resolutionMinutes: 480, // 8 hours
      businessHoursStart: '09:00',
      businessHoursEnd: '17:00',
      tenantId,
    },
    {
      propertyId: property.id,
      category: 'maintenance',
      priority: 'normal',
      firstResponseMinutes: 240,
      resolutionMinutes: 1440, // 24 hours (3 business days)
      businessHoursStart: '09:00',
      businessHoursEnd: '17:00',
      tenantId,
    },
  ];

  for (const policy of slaPolicies) {
    const created = await prisma.slaPolicy.upsert({
      where: {
        propertyId_category_priority: {
          propertyId: policy.propertyId,
          category: policy.category,
          priority: policy.priority,
        },
      },
      update: {},
      create: policy,
    });
    console.log(
      `✅ Created SLA policy: ${created.category}/${created.priority} - ${created.resolutionMinutes}min`
    );
  }

  console.log('✨ Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
