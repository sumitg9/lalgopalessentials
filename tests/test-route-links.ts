import { prisma } from "../src/lib/prisma";

async function testRoutes() {
  const order = await prisma.order.findFirst();
  if (!order) {
    console.log("No order found");
    return;
  }

  const orderUrl = `http://localhost:3000/orders/${order.id}`;
  const posTxnUrl = `http://localhost:3000/pos/transactions/${order.id}`;

  const resOrder = await fetch(orderUrl);
  console.log(`GET ${orderUrl} -> HTTP Status: ${resOrder.status}`);

  const resPosTxn = await fetch(posTxnUrl);
  console.log(`GET ${posTxnUrl} -> HTTP Status: ${resPosTxn.status}`);
}

testRoutes()
  .then(() => prisma.$disconnect())
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
