const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config();

const mongoose = require('mongoose');
const connectDB = require('../src/config/db');
const User = require('../src/models/User');
const Job = require('../src/models/Job');
const Service = require('../src/models/Service');
const Product = require('../src/models/Product');
const ForumPost = require('../src/models/ForumPost');
const Comment = require('../src/models/Comment');
const HelpRequest = require('../src/models/HelpRequest');
const Application = require('../src/models/Application');
const Request = require('../src/models/Request');
const Notification = require('../src/models/Notification');

async function upsertUser({ name, email, password, role, phone, location, bio, skills }) {
  let user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    user = await User.create({
      name,
      email: email.toLowerCase(),
      password,
      role,
      phone,
      location,
      bio,
      skills,
      isActive: true,
    });
  }
  return user;
}

async function ensureDoc(Model, query, docData, legacyQuery = null) {
  const existing = await Model.findOne(query);
  if (existing) return { doc: existing, created: false };
  if (legacyQuery) {
    const legacy = await Model.findOne(legacyQuery);
    if (legacy) {
      Object.assign(legacy, docData);
      await legacy.save();
      return { doc: legacy, created: false };
    }
  }
  const doc = await Model.create(docData);
  return { doc, created: true };
}

async function seedDatabase(uriOverride) {
  await connectDB(uriOverride);

  const adminEmail = process.env.ADMIN_EMAIL || 'admin@gramaconnect.local';
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@12345';
  const adminName = process.env.ADMIN_NAME || 'CivicLink Admin';

  const admin = await upsertUser({
    name: adminName,
    email: adminEmail,
    password: adminPassword,
    role: 'admin',
    phone: '+91 90000 00001',
    location: 'CivicLink Central Office, Ward 1',
    bio: 'Platform administrator overseeing community safety and verified listings.',
    skills: ['Community Moderation', 'Operations'],
  });

  const citizen1 = await upsertUser({
    name: 'Lakshmi Devi',
    email: 'lakshmi@gramaconnect.local',
    password: 'Password@123',
    role: 'citizen',
    phone: '+91 98450 11223',
    location: 'Green Valley, Ward 3',
    bio: 'Local organic gardener and active neighborhood volunteer.',
    skills: ['Gardening', 'Tailoring', 'Community Organizing'],
  });

  const citizen2 = await upsertUser({
    name: 'Ramesh Kumar',
    email: 'ramesh@gramaconnect.local',
    password: 'Password@123',
    role: 'citizen',
    phone: '+91 98450 44556',
    location: 'Market Road, Ward 5',
    bio: 'Small shop owner looking for local delivery helpers and seasonal staff.',
    skills: ['Inventory Management', 'Local Commerce'],
  });

  const provider1 = await upsertUser({
    name: 'Suresh Nair',
    email: 'suresh@gramaconnect.local',
    password: 'Password@123',
    role: 'provider',
    phone: '+91 98450 77889',
    location: 'Temple Street, Ward 2',
    bio: 'Licensed electrician and appliance repair technician with 9 years of experience.',
    skills: ['Wiring', 'Inverter Setup', 'Appliance Repair'],
  });

  const provider2 = await upsertUser({
    name: 'Meena Sharma',
    email: 'meena@gramaconnect.local',
    password: 'Password@123',
    role: 'provider',
    phone: '+91 98450 99001',
    location: 'School Lane, Ward 4',
    bio: 'Mathematics & Science tutor and certified tailoring instructor.',
    skills: ['Math Tutoring', 'Science Coaching', 'Custom Tailoring'],
  });

  // 12 Realistic Local Jobs (clear, dignified English)
  const jobSeeds = [
    {
      legacyTitle: 'Part-Time Grocery & Parcel Delivery Helper',
      title: 'Part-Time Grocery & Parcel Delivery Rider',
      description:
        'Deliver morning and evening neighborhood orders within a 5 km radius of Market Road. Bicycle or two-wheeler preferred; fuel allowance included.',
      category: 'Delivery & Driving',
      location: 'Market Road, Ward 5',
      salary: '₹550 / day',
      jobType: 'Daily Wage',
      image: '/images/job-delivery.jpg',
      creator: citizen2._id,
      status: 'Open',
    },
    {
      title: 'Organic Kitchen Garden Caretaker',
      legacyTitle: 'Organic Kitchen Garden Maintenance Assistant',
      description:
        'Care for an organic vegetable garden twice a week—soil preparation, composting, and harvesting fresh produce in Green Valley.',
      category: 'Agriculture & Farming',
      location: 'Green Valley, Ward 3',
      salary: '₹450 / visit',
      jobType: 'Part-Time',
      image: '/images/job-farming.jpg',
      creator: citizen1._id,
      status: 'Open',
    },
    {
      legacyTitle: 'Shop Counter & Billing Assistant',
      title: 'Shop Counter & Billing Associate',
      description:
        'Neighborhood store seeks a courteous counter associate for daytime hours (9:00 AM to 5:00 PM) with basic arithmetic skills.',
      category: 'Retail & Shop',
      location: 'Market Road, Ward 5',
      salary: '₹12,000 / month',
      jobType: 'Full-Time',
      image: '/images/job-retail.jpg',
      creator: citizen2._id,
      status: 'In Progress',
    },
    {
      legacyTitle: 'Community Hall Festival Setup Crew',
      title: 'Community Harvest Fest Event Crew',
      description:
        'Join a 4-member team setting up seating, lighting stands, and food stalls for the upcoming weekend Harvest Fest.',
      category: 'Events & Hospitality',
      location: 'Town Square, Ward 1',
      salary: '₹700 / day',
      jobType: 'Daily Wage',
      image: '/images/job-events.jpg',
      creator: citizen1._id,
      status: 'Open',
    },
    {
      legacyTitle: 'Masonry & Boundary Wall Repair Worker',
      title: 'Masonry & Boundary Wall Technician',
      description:
        'Experienced mason needed for repairing a 20-foot compound wall and plastering work. All tools and cement materials provided on site.',
      category: 'Construction & Labor',
      location: 'Temple Street, Ward 2',
      salary: '₹850 / day',
      jobType: 'Contract',
      image: '/images/job-construction.jpg',
      creator: provider1._id,
      status: 'Open',
    },
    {
      legacyTitle: 'Evening Primary School Homework Mentor',
      title: 'Evening Primary School Study Mentor',
      description:
        'Patient mentor to guide 6 primary school students with reading, writing, and arithmetic between 4:30 PM and 6:30 PM.',
      category: 'Teaching & Tutoring',
      location: 'School Lane, Ward 4',
      salary: '₹6,500 / month',
      jobType: 'Part-Time',
      image: '/images/job-teaching.jpg',
      creator: provider2._id,
      status: 'Completed',
    },
    {
      legacyTitle: 'Morning Milk & Newspaper Delivery Helper',
      title: 'Morning Milk & Newspaper Carrier',
      description:
        'Deliver fresh milk packets and daily newspapers to nearby homes between 5:30 AM and 8:00 AM. Cycle or scooter is convenient.',
      category: 'Delivery & Driving',
      location: 'Town Square, Ward 1',
      salary: '₹400 / day',
      jobType: 'Daily Wage',
      image: '/images/job-milk-delivery.jpg',
      creator: citizen2._id,
      status: 'Open',
    },
    {
      legacyTitle: 'Wedding & Function Cooking Helper',
      title: 'Catering & Banquet Kitchen Assistant',
      description:
        'Work alongside our head chef preparing fresh ingredients, serving meals, and organizing kitchenware at local weddings and gatherings.',
      category: 'Events & Hospitality',
      location: 'Temple Street, Ward 2',
      salary: '₹650 / day',
      jobType: 'Daily Wage',
      image: '/images/job-catering.jpg',
      creator: citizen1._id,
      status: 'Open',
    },
    {
      title: 'Senior Care & Daytime Companion',
      legacyTitle: 'Elderly Care & Walking Companion',
      description:
        'Provide warm daytime companionship for an elderly resident—preparing tea and lunch, tracking daily medicines, and taking an evening walk.',
      category: 'Domestic & Care',
      location: 'Green Valley, Ward 3',
      salary: '₹9,000 / month',
      jobType: 'Full-Time',
      image: '/images/job-care.jpg',
      creator: citizen1._id,
      status: 'Open',
    },
    {
      legacyTitle: 'Farm Field & Harvest Loading Helper',
      title: 'Agricultural Field & Harvest Associate',
      description:
        'Join our farm team for seed sowing, field weeding, and loading harvested grain sacks onto the tractor.',
      category: 'Agriculture & Farming',
      location: 'Riverbank Road, Ward 6',
      salary: '₹600 / day',
      jobType: 'Daily Wage',
      image: '/images/job-harvest.jpg',
      creator: citizen2._id,
      status: 'Open',
    },
    {
      legacyTitle: 'Bike & Scooter Repair Shop Helper',
      title: 'Two-Wheeler Service Garage Apprentice',
      description:
        'Train and assist at our main road garage with tyre repairs, washing, and routine oil changes. Enthusiastic learners welcome.',
      category: 'Skilled Trade',
      location: 'Market Road, Ward 5',
      salary: '₹8,500 / month',
      jobType: 'Full-Time',
      image: '/images/job-garage.jpg',
      creator: provider1._id,
      status: 'Open',
    },
    {
      legacyTitle: 'Morning Home Cleaning & Dishwashing Helper',
      title: 'Morning Housekeeping & Kitchen Caretaker',
      description:
        'Daily sweeping, mopping, and kitchen upkeep for a 2-bedroom family residence from 8:00 AM to 10:00 AM.',
      category: 'Domestic & Care',
      location: 'School Lane, Ward 4',
      salary: '₹4,500 / month',
      jobType: 'Part-Time',
      image: '/images/job-housekeeping.jpg',
      creator: provider2._id,
      status: 'Open',
    },
  ];

  const createdJobs = [];
  for (const item of jobSeeds) {
    const { legacyTitle, ...j } = item;
    const { doc, created } = await ensureDoc(
      Job,
      { title: j.title, creator: j.creator },
      j,
      legacyTitle ? { title: legacyTitle, creator: j.creator } : null
    );
    if (!created && j.image && (!doc.image || doc.image.startsWith('/images/'))) {
      if (doc.image !== j.image) {
        doc.image = j.image;
        await doc.save();
      }
    }
    createdJobs.push(doc);
  }

  // 6 Realistic Services
  const serviceSeeds = [
    {
      title: 'Home Electrical Wiring & Inverter Repair',
      description:
        'Complete home electrical fault diagnosis, switchboard replacement, ceiling fan installation, and inverter/battery backup servicing.',
      category: 'Electrician',
      price: 250,
      isFree: false,
      priceUnit: 'inspection + parts',
      location: 'Temple Street, Ward 2',
      availability: 'Mon–Sat, 8:00 AM – 7:00 PM',
      image: '/images/service-electrician.jpg',
      provider: provider1._id,
    },
    {
      title: 'Leak Fix, Tap Replacement & Plumbing Care',
      description:
        'Fast repair for leaking taps, bathroom fittings, water tank float valves, and kitchen sink blockages across nearby wards.',
      category: 'Plumber',
      price: 200,
      isFree: false,
      priceUnit: 'per visit',
      location: 'Temple Street, Ward 2',
      availability: 'Daily, 7:30 AM – 6:30 PM',
      image: '/images/service-plumber.jpg',
      provider: provider1._id,
    },
    {
      title: 'Class 5–10 Mathematics & Science Tuition',
      description:
        'Small-group and one-on-one concept building for school students with weekly practice tests and doubt-clearing sessions.',
      category: 'Tutor',
      price: 1200,
      isFree: false,
      priceUnit: 'per month',
      location: 'School Lane, Ward 4',
      availability: 'Mon–Fri, 4:00 PM – 7:30 PM',
      image: '/images/service-tutor.jpg',
      provider: provider2._id,
    },
    {
      title: 'Custom Blouse Stitching & Garment Alterations',
      description:
        'Neat, timely tailoring for daily wear, school uniforms, saree blouses, and urgent trouser/kurta alterations.',
      category: 'Tailor',
      price: 150,
      isFree: false,
      priceUnit: 'starting price',
      location: 'School Lane, Ward 4',
      availability: 'Tue–Sun, 10:00 AM – 6:00 PM',
      image: '/images/service-tailor.jpg',
      provider: provider2._id,
    },
    {
      legacyTitle: 'Weekend Senior Citizen Tech & Form Filling Help',
      title: 'Senior Citizen Banking & Form Guidance',
      description:
        'Free community guidance for elderly neighbors on online pension forms, mobile banking basics, and utility bill payments.',
      category: 'Home assistance',
      price: 0,
      isFree: true,
      priceUnit: 'Free Community Service',
      location: 'School Lane, Ward 4',
      availability: 'Sat–Sun, 10:00 AM – 1:00 PM',
      image: '/images/service-assistance.jpg',
      provider: provider2._id,
    },
    {
      title: 'Mixer, Grinder & Small Appliance Repair',
      description:
        'Affordable repair for kitchen mixers, electric irons, water heaters, and table fans with 30-day workmanship guarantee.',
      category: 'Repair',
      price: 150,
      isFree: false,
      priceUnit: 'base service',
      location: 'Temple Street, Ward 2',
      availability: 'Mon–Sat, 9:00 AM – 6:00 PM',
      image: '/images/service-appliance.jpg',
      provider: provider1._id,
    },
    {
      title: 'Doorstep Cycle & Scooter Puncture Fix',
      description:
        'Quick tube puncture repair, air filling, and brake tightening right near your home or roadside.',
      category: 'Repair',
      price: 80,
      isFree: false,
      priceUnit: 'per repair',
      location: 'Market Road, Ward 5',
      availability: 'Daily, 7:00 AM – 8:00 PM',
      image: '/images/service-repair.jpg',
      provider: provider1._id,
    },
    {
      title: 'Wooden Door, Window & Bed Repair',
      description:
        'Fix loose door hinges, wooden bed frames, cupboard locks, and window latches at fair local rates.',
      category: 'Carpenter',
      price: 300,
      isFree: false,
      priceUnit: 'per visit',
      location: 'Temple Street, Ward 2',
      availability: 'Mon–Sat, 9:00 AM – 6:00 PM',
      image: '/images/service-carpenter.jpg',
      provider: provider1._id,
    },
    {
      title: 'Water Tank Wash & Home Deep Cleaning',
      description:
        'Clean drinking water overhead tanks, bathrooms, and kitchen tiles safely using mild, safe cleaners.',
      category: 'Cleaning',
      price: 500,
      isFree: false,
      priceUnit: 'per tank / room',
      location: 'Green Valley, Ward 3',
      availability: 'Tue–Sun, 8:00 AM – 5:00 PM',
      image: '/images/service-cleaning.jpg',
      provider: provider1._id,
    },
    {
      legacyTitle: 'Simple Spoken English & Reading Help',
      title: 'Spoken English & Reading Coaching',
      description:
        'Clear daily spoken English, school homework guidance, and reading practice for local school students.',
      category: 'Tutor',
      price: 800,
      isFree: false,
      priceUnit: 'per month',
      location: 'School Lane, Ward 4',
      availability: 'Mon–Fri, 5:00 PM – 7:00 PM',
      image: '/images/service-english.jpg',
      provider: provider2._id,
    },
    {
      title: 'School Uniform & Daily Clothes Stitching',
      description:
        'Fast stitching, zip replacement, pant hemming, and school uniform fitting with same-day urgent option.',
      category: 'Tailor',
      price: 120,
      isFree: false,
      priceUnit: 'starting price',
      location: 'Town Square, Ward 1',
      availability: 'Mon–Sat, 10:00 AM – 7:00 PM',
      image: '/images/service-uniform.jpg',
      provider: provider2._id,
    },
    {
      legacyTitle: 'Free Ration Card & Pension Form Help',
      title: 'Free Ration Card & Pension Application Support',
      description:
        'Free guidance for filling out ration card updates, school scholarship forms, and senior pension paperwork.',
      category: 'Other services',
      price: 0,
      isFree: true,
      priceUnit: 'Free Community Service',
      location: 'Town Square, Ward 1',
      availability: 'Sat–Sun, 10:00 AM – 1:00 PM',
      image: '/images/service-paperwork.jpg',
      provider: provider2._id,
    },
  ];

  const createdServices = [];
  for (const item of serviceSeeds) {
    const { legacyTitle, ...s } = item;
    const { doc, created } = await ensureDoc(
      Service,
      { title: s.title, provider: s.provider },
      s,
      legacyTitle ? { title: legacyTitle, provider: s.provider } : null
    );
    if (!created && s.image && (!doc.image || doc.image.startsWith('/images/'))) {
      if (doc.image !== s.image) {
        doc.image = s.image;
        await doc.save();
      }
    }
    createdServices.push(doc);
  }

  // 6 Realistic Products
  const productSeeds = [
    {
      name: 'Fresh Organic Vegetable Basket (5 kg)',
      description:
        'Hand-picked chemical-free tomatoes, okra, spinach, ridge gourd, and curry leaves harvested fresh every morning from our Ward 3 garden.',
      price: 220,
      category: 'Fresh Produce',
      image: '/images/product-veggies.jpg',
      location: 'Green Valley, Ward 3',
      seller: citizen1._id,
      isAvailable: true,
    },
    {
      name: 'Handwoven Bamboo Storage Baskets (Set of 2)',
      description:
        'Eco-friendly, sturdy bamboo baskets crafted locally. Ideal for kitchen produce, laundry, or living room organization.',
      price: 480,
      category: 'Handmade & Crafts',
      image: '/images/product-basket.jpg',
      location: 'Green Valley, Ward 3',
      seller: citizen1._id,
      isAvailable: true,
    },
    {
      name: 'Pure Forest Wildflower Honey (500g)',
      description:
        'Unprocessed raw honey sourced from local beekeepers near the foothill farms. Packed in sterilized glass jars.',
      price: 360,
      category: 'Fresh Produce',
      image: '/images/product-honey.jpg',
      location: 'Market Road, Ward 5',
      seller: citizen2._id,
      isAvailable: true,
    },
    {
      name: 'Terracotta Clay Water Pot (Matka - 12L)',
      description:
        'Traditional handmade clay cooling pot with brass tap fitted. Naturally cools drinking water without electricity.',
      price: 420,
      category: 'Household',
      image: '/images/product-pottery.jpg',
      location: 'Market Road, Ward 5',
      seller: citizen2._id,
      isAvailable: true,
    },
    {
      name: 'Refurbished Pedal Sewing Machine',
      description:
        'Well-maintained cast-iron sewing machine, freshly oiled and serviced. Great for home tailoring startups.',
      price: 3800,
      category: 'Tools & Equipment',
      image: '/images/product-sewing.jpg',
      location: 'School Lane, Ward 4',
      seller: provider2._id,
      isAvailable: true,
    },
    {
      name: 'Pre-owned Study Desk & Wooden Chair',
      description:
        'Solid teakwood student study desk with side drawer and matching chair in clean condition. Easy ground-floor pickup.',
      price: 2400,
      category: 'Furniture',
      image: '/images/product-desk.jpg',
      location: 'Temple Street, Ward 2',
      seller: provider1._id,
      isAvailable: true,
    },
    {
      name: 'Fresh Farm Cow Milk (1 Litre Daily)',
      description:
        'Pure, fresh morning cow milk directly from our small home dairy. Delivered in clean steel containers nearby.',
      price: 60,
      category: 'Fresh Produce',
      image: '/images/product-milk.jpg',
      location: 'Green Valley, Ward 3',
      seller: citizen1._id,
      isAvailable: true,
    },
    {
      name: 'Homemade Mango & Lemon Pickle (500g Jar)',
      description:
        'Traditional sun-dried mango and lemon pickle made at home with cold-pressed mustard oil and no preservatives.',
      price: 180,
      category: 'Fresh Produce',
      image: '/images/product-pickle.jpg',
      location: 'Town Square, Ward 1',
      seller: citizen1._id,
      isAvailable: true,
    },
    {
      name: 'Fresh Country Eggs (Pack of 12)',
      description:
        'Farm-fresh country chicken eggs collected daily from free-range backyard hens.',
      price: 110,
      category: 'Fresh Produce',
      image: '/images/product-eggs.jpg',
      location: 'Green Valley, Ward 3',
      seller: citizen2._id,
      isAvailable: true,
    },
    {
      name: 'Steel Garden Hoe & Grass Sickle Set',
      description:
        'Strong hand-forged weeding hoe and grass sickle with smooth wooden handles for kitchen gardens and farms.',
      price: 340,
      category: 'Tools & Equipment',
      image: '/images/product-tools.jpg',
      location: 'Market Road, Ward 5',
      seller: citizen2._id,
      isAvailable: true,
    },
    {
      name: 'Cotton Handloom Bedsheet & 2 Pillow Covers',
      description:
        'Soft, breathable 100% cotton double bedsheet woven by local weavers. Easy to wash and long-lasting.',
      price: 550,
      category: 'Clothing',
      image: '/images/product-cloth.jpg',
      location: 'School Lane, Ward 4',
      seller: provider2._id,
      isAvailable: true,
    },
    {
      name: 'School Story & Science Book Bundle (8 Books)',
      description:
        'Clean, gently used Class 4 to 6 story books and science activity guides for school children.',
      price: 290,
      category: 'Books & Study',
      image: '/images/product-books.jpg',
      location: 'Temple Street, Ward 2',
      seller: provider1._id,
      isAvailable: true,
    },
  ];

  const createdProducts = [];
  for (const p of productSeeds) {
    const { doc, created } = await ensureDoc(Product, { name: p.name, seller: p.seller }, p);
    if (!created && (!doc.image || doc.image.endsWith('.svg'))) {
      doc.image = p.image;
      await doc.save();
    }
    createdProducts.push(doc);
  }

  // 6 Community Forum Posts
  const postSeeds = [
    {
      author: citizen1._id,
      title: 'Annual Grama Harvest Fest & Craft Mela — This Sunday!',
      content:
        'Join neighbors at Town Square this Sunday from 9 AM to 6 PM for fresh farm produce stalls, handmade crafts, children’s games, and community lunch. Volunteers needed for stall setup at 7:30 AM.',
      category: 'Local Event / Fest',
      location: 'Town Square, Ward 1',
      image: '/images/forum-mela.jpg',
      likes: [citizen2._id, provider1._id, provider2._id],
    },
    {
      author: provider1._id,
      title: 'Ward 2 Streetlight Repair Update & Safety Check',
      content:
        'Three dark stretches near Temple Street corner have been fixed by the panchayat team yesterday. If any lane still has flickering bulbs, please reply with the pole number so we can compile a list.',
      category: 'Community Update',
      location: 'Temple Street, Ward 2',
      image: '/images/forum-streetlight.jpg',
      likes: [citizen1._id, citizen2._id],
    },
    {
      author: citizen2._id,
      title: 'Weekend Farmers & Small Makers Market — Stall Slots Open',
      content:
        'We have 6 free table spaces outside Market Road Cooperative Hall every Saturday morning for home bakers, tailors, and vegetable growers. Message or comment to reserve a spot!',
      category: 'Community Update',
      location: 'Market Road, Ward 5',
      image: '/images/forum-market.jpg',
      likes: [citizen1._id, provider2._id],
    },
    {
      author: provider2._id,
      title: 'Free Evening Reading Circle for Children Starting Next Week',
      content:
        'Every Wednesday and Friday at 5 PM, I will host a 1-hour storybook reading and homework circle at School Lane Community Library. All school children are welcome!',
      category: 'Success Story',
      location: 'School Lane, Ward 4',
      image: '/images/forum-reading.jpg',
      likes: [citizen1._id, citizen2._id, provider1._id],
    },
    {
      author: citizen1._id,
      title: 'Coordinating Weekly Bulk Grocery Runs for Elderly Neighbors',
      content:
        'Several seniors living alone on Green Valley Lane find it hard to carry heavy rice bags and gas cylinders. Let us form a 4-person weekend volunteer rotation so nobody struggles alone.',
      category: 'Daily Help Callout',
      location: 'Green Valley, Ward 3',
      image: '/images/forum-groceries.jpg',
      likes: [provider2._id],
    },
    {
      author: citizen2._id,
      title: 'Water Tank Cleaning Schedule & Supply Timing Notice',
      content:
        'Overhead tank cleaning in Ward 4 and Ward 5 is scheduled for Thursday 11 AM to 3 PM. Please store drinking water beforehand and share this notice with elderly neighbors.',
      category: 'Problem Discussion',
      location: 'Market Road, Ward 5',
      image: '/images/forum-watertank.jpg',
      likes: [provider1._id],
    },
  ];

  const createdPosts = [];
  for (const postData of postSeeds) {
    const { doc, created } = await ensureDoc(
      ForumPost,
      { title: postData.title, author: postData.author },
      postData
    );
    if (!created && !doc.image && postData.image) {
      doc.image = postData.image;
      await doc.save();
    }
    createdPosts.push({ doc, created });
  }

  // Add sample comments on first post if none exist
  if (createdPosts[0]?.doc) {
    const firstPost = createdPosts[0].doc;
    const existingComments = await Comment.countDocuments({ post: firstPost._id });
    if (existingComments === 0) {
      await Comment.create([
        {
          post: firstPost._id,
          author: provider2._id,
          content: 'Count me in! I can bring 2 folding tables and help coordinate the craft stalls.',
        },
        {
          post: firstPost._id,
          author: citizen2._id,
          content: 'We will sponsor drinking water jars for all volunteers on Sunday morning.',
        },
      ]);
      firstPost.commentsCount = 2;
      await firstPost.save();
    }
  }

  // 4 Realistic Help Requests
  const helpSeeds = [
    {
      title: 'Need Help Carrying Monthly Rice Bag & Groceries',
      description:
        'Looking for someone nearby to help carry a 25 kg rice bag and vegetable crate from Market Road bus stop to my ground-floor home (about 300 meters).',
      category: 'Carrying Groceries',
      location: 'Green Valley, Ward 3',
      helpType: 'free',
      budget: 0,
      urgency: 'Normal',
      image: '/images/help-groceries.jpg',
      requester: citizen1._id,
      isAnonymous: false,
      status: 'Pending',
    },
    {
      title: 'Assist Elderly Resident with LPG Gas Cylinder Pickup',
      description:
        'Living alone and recovering from a knee sprain. Need a trustworthy neighbor to help collect and connect my refilled LPG cylinder from the delivery van.',
      category: 'Fetching Gas',
      location: 'School Lane, Ward 4',
      helpType: 'paid',
      budget: 150,
      urgency: 'Urgent',
      image: '/images/help-gas.jpg',
      requester: citizen1._id,
      isAnonymous: true,
      status: 'Pending',
    },
    {
      title: 'Two Volunteers Needed for Community Clean-Up Drive',
      description:
        'Organizing a morning neighborhood park clean-up and sapling planting session. Gloves and refreshments will be provided.',
      category: 'Event Organization',
      location: 'Town Square, Ward 1',
      helpType: 'free',
      budget: 0,
      urgency: 'Normal',
      image: '/images/help-cleanup.jpg',
      requester: citizen2._id,
      isAnonymous: false,
      status: 'Pending',
    },
    {
      title: 'Pharmacy & Clinic Visit Escort for Senior Citizen',
      description:
        'Need someone to accompany my 74-year-old aunt to the local primary health clinic at 10 AM tomorrow and help bring medicines home.',
      category: 'Elderly Assistance',
      location: 'Temple Street, Ward 2',
      helpType: 'paid',
      budget: 250,
      urgency: 'Urgent',
      image: '/images/help-elderly.jpg',
      requester: citizen2._id,
      isAnonymous: false,
      status: 'Pending',
    },
  ];

  for (const h of helpSeeds) {
    const { doc, created } = await ensureDoc(
      HelpRequest,
      { title: h.title, requester: h.requester },
      h
    );
    if (!created && !doc.image && h.image) {
      doc.image = h.image;
      await doc.save();
    }
  }

  // Seed one sample job application + one sample service request if none exist
  const appCount = await Application.countDocuments();
  if (appCount === 0 && createdJobs[0]) {
    await Application.create({
      job: createdJobs[0]._id,
      applicant: provider1._id,
      coverNote: 'I have a two-wheeler and know all lanes in Ward 3 and Ward 5 well.',
      status: 'Pending',
      statusHistory: [
        { status: 'Pending', changedBy: provider1._id, note: 'Application submitted' },
      ],
    });
  }

  const reqCount = await Request.countDocuments();
  if (reqCount === 0 && createdServices[0]) {
    await Request.create({
      requestType: 'service',
      fromUser: citizen1._id,
      toUser: provider1._id,
      service: createdServices[0]._id,
      message: 'Our inverter is beeping continuously since morning. Could you inspect it today?',
      preferredDate: 'Tomorrow, 10:00 AM',
      status: 'Pending',
      statusHistory: [
        { status: 'Pending', changedBy: citizen1._id, note: 'Service request submitted' },
      ],
    });
  }

  const notifCount = await Notification.countDocuments();
  if (notifCount === 0) {
    await Notification.create({
      recipient: citizen1._id,
      actor: admin._id,
      type: 'system',
      title: 'Welcome to CivicLink!',
      message: 'Explore local jobs, trusted services, marketplace items, and community help.',
      link: '/dashboard',
    });
  }

  return {
    admin: admin.email,
    citizens: [citizen1.email, citizen2.email],
    providers: [provider1.email, provider2.email],
  };
}

if (require.main === module) {
  seedDatabase()
    .then((summary) => {
      console.log('GramaConnect database seeded successfully:', summary);
      return mongoose.connection.close();
    })
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed failed:', err);
      process.exit(1);
    });
}

module.exports = { seedDatabase };
