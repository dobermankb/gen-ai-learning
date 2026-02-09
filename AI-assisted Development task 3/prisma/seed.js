const { PrismaClient } = require('@prisma/client');
const dayjs = require('dayjs');

const prisma = new PrismaClient();

function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
function randFloat(min, max) {
  return Math.round((Math.random() * (max - min) + min) * 100) / 100;
}

async function main() {
  const statuses = ['PENDING', 'PAID', 'SHIPPED', 'CANCELLED'];
  const customers = ['Aruzhan', 'Magzhan', 'Dana', 'Alisher', 'Amina', 'Ilya', 'Nargiz', 'Timur'];

  await prisma.order.deleteMany();

  const orders = Array.from({ length: 50 }).map((_, i) => {
    const daysAgo = rand(0, 60);
    return {
      customer: customers[rand(0, customers.length - 1)] + ` #${i + 1}`,
      status: statuses[rand(0, statuses.length - 1)],
      amount: randFloat(5, 2000),
      createdAt: dayjs().subtract(daysAgo, 'day').toDate()
    };
  });

  await prisma.order.createMany({ data: orders });
  console.log('Seeded 50 orders');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
