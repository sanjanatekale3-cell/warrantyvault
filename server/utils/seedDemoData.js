const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const User = require('../models/User');
const Product = require('../models/Product');
const ServiceRecord = require('../models/ServiceRecord');
const Document = require('../models/Document');
const { DEMO_EMAIL } = require('../config/demo');

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads');

const dateOffset = (days) => {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + days);
  return date;
};

const productSeeds = [
  {
    name: 'iPhone 14 Pro',
    brand: 'Apple',
    category: 'Mobile',
    purchaseDate: dateOffset(-353),
    purchasePrice: 124000,
    invoiceNumber: 'DEMO-INV-IPH14',
    store: 'Sample Electronics',
    serialNumber: 'DEMO-IPH-1401',
    warrantyStart: dateOffset(-353),
    warrantyEnd: dateOffset(12),
    warrantyProvider: 'AppleCare',
    coverageDetails: 'Sample coverage details for parts and service.',
  },
  {
    name: 'Dell XPS 13',
    brand: 'Dell',
    category: 'Laptop',
    purchaseDate: dateOffset(-375),
    purchasePrice: 98000,
    invoiceNumber: 'DEMO-INV-DXPS',
    store: 'Sample Electronics',
    serialNumber: 'DEMO-DXPS-1301',
    warrantyStart: dateOffset(-375),
    warrantyEnd: dateOffset(-10),
    warrantyProvider: 'Dell Support',
    coverageDetails: 'Example expired warranty for exploring history views.',
  },
  {
    name: 'Samsung 4K Smart TV',
    brand: 'Samsung',
    category: 'TV',
    purchaseDate: dateOffset(-275),
    purchasePrice: 76000,
    invoiceNumber: 'DEMO-INV-SAMTV',
    store: 'Sample Electronics',
    serialNumber: 'DEMO-SAM-TV01',
    warrantyStart: dateOffset(-275),
    warrantyEnd: dateOffset(90),
    warrantyProvider: 'Samsung Care',
    coverageDetails: 'Sample panel and repair coverage.',
  },
  {
    name: 'Canon EOS R50',
    brand: 'Canon',
    category: 'Camera',
    purchaseDate: dateOffset(-185),
    purchasePrice: 82000,
    invoiceNumber: 'DEMO-INV-CANON',
    store: 'Sample Camera Shop',
    serialNumber: 'DEMO-CAN-R500',
    warrantyStart: dateOffset(-185),
    warrantyEnd: dateOffset(180),
    warrantyProvider: 'Canon India',
    coverageDetails: 'Sample camera warranty coverage.',
  },
];

const serviceSeeds = [
  {
    productName: 'iPhone 14 Pro',
    serviceDate: dateOffset(-30),
    serviceType: 'Repair',
    description: 'Demo record: screen replacement and device test completed.',
    serviceCenter: 'Sample Authorized Service',
    cost: 15000,
  },
  {
    productName: 'Dell XPS 13',
    serviceDate: dateOffset(-55),
    serviceType: 'Maintenance',
    description: 'Demo record: cooling system cleaned and diagnostics completed.',
    serviceCenter: 'Sample Service Desk',
    cost: 4200,
  },
  {
    productName: 'Samsung 4K Smart TV',
    serviceDate: dateOffset(-12),
    serviceType: 'Inspection',
    description: 'Demo record: firmware update and panel inspection completed.',
    serviceCenter: 'Sample TV Service Center',
    cost: 3800,
  },
];

const documentSeeds = [
  {
    productName: 'iPhone 14 Pro',
    title: 'Sample iPhone invoice',
    docType: 'Invoice',
    fileName: 'sample-iphone-invoice.txt',
    storedName: 'demo-iphone-invoice.txt',
    contents: 'WarrantyVault demo document\nSample invoice for iPhone 14 Pro.\nFictional data for demonstration only.\n',
  },
  {
    productName: 'Samsung 4K Smart TV',
    title: 'Sample TV warranty card',
    docType: 'Warranty Card',
    fileName: 'sample-tv-warranty-card.txt',
    storedName: 'demo-tv-warranty-card.txt',
    contents: 'WarrantyVault demo document\nSample warranty card for Samsung 4K Smart TV.\nFictional data for demonstration only.\n',
  },
];

module.exports = async function seedDemoData() {
  let user = await User.findOne({ email: DEMO_EMAIL });
  if (user && !user.isDemo) {
    throw new Error(`The demo email ${DEMO_EMAIL} belongs to a non-demo account`);
  }

  if (!user) {
    const password = crypto.randomBytes(32).toString('hex');
    user = await User.create({
      name: 'WarrantyVault Demo',
      email: DEMO_EMAIL,
      password: await bcrypt.hash(password, 10),
      role: 'user',
      isDemo: true,
      emailReminders: false,
      reminderDays: 30,
    });
  }

  const productsByName = new Map();
  for (const productSeed of productSeeds) {
    let product = await Product.findOne({ user: user._id, name: productSeed.name });
    if (!product) {
      product = await Product.create({ ...productSeed, user: user._id });
    } else {
      Object.assign(product, productSeed);
      await product.save();
    }
    productsByName.set(product.name, product);
  }

  for (const serviceSeed of serviceSeeds) {
    const product = productsByName.get(serviceSeed.productName);
    const serviceData = {
      serviceDate: serviceSeed.serviceDate,
      serviceType: serviceSeed.serviceType,
      description: serviceSeed.description,
      serviceCenter: serviceSeed.serviceCenter,
      cost: serviceSeed.cost,
    };
    let service = await ServiceRecord.findOne({
      user: user._id,
      product: product._id,
      description: serviceSeed.description,
    });
    if (!service) {
      service = await ServiceRecord.create({ ...serviceData, product: product._id, user: user._id });
    } else {
      Object.assign(service, serviceData);
      await service.save();
    }
  }

  await fs.promises.mkdir(UPLOAD_DIR, { recursive: true });
  for (const documentSeed of documentSeeds) {
    const product = productsByName.get(documentSeed.productName);
    const filePath = path.join(UPLOAD_DIR, documentSeed.storedName);
    await fs.promises.writeFile(filePath, documentSeed.contents, 'utf8');

    const exists = await Document.exists({ user: user._id, title: documentSeed.title });
    if (!exists) {
      await Document.create({
        user: user._id,
        product: product._id,
        title: documentSeed.title,
        docType: documentSeed.docType,
        fileName: documentSeed.fileName,
        storedName: documentSeed.storedName,
        mimeType: 'text/plain',
        size: Buffer.byteLength(documentSeed.contents),
      });
    }
  }

  console.log('🧩 Read-only demo account is ready:', DEMO_EMAIL);
  return user;
};
