require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const User = require("./models/User");
const Post = require("./models/Post");

// Helper to create a Date N days ago so seeded dates stay valid and recent
function daysAgo(days) {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d;
}

async function seedDatabase() {
  await connectDB();

  // Clear existing demo data so re-running seed.js stays clean
  await Post.deleteMany({});
  await User.deleteMany({});

  // Create 3 demo student accounts (User pre-save hook hashes Test@1234)
  const users = await User.create([
    {
      name: "Aarav Sharma",
      email: "aarav@campus.edu",
      password: "Test@1234",
      phone: "9876543210",
    },
    {
      name: "Priya Nair",
      email: "priya@campus.edu",
      password: "Test@1234",
      phone: "9876501234",
    },
    {
      name: "Rohan Verma",
      email: "rohan@campus.edu",
      password: "Test@1234",
      phone: "9812345678",
    },
  ]);

  const [aarav, priya, rohan] = users;

  // 12 posts including 4 clear LOST/FOUND matching pairs + 4 standalone posts
  const samplePosts = [
    // Pair 1: Black leather wallet near Main Canteen
    {
      user: aarav._id,
      type: "LOST",
      title: "Black leather wallet near canteen",
      description:
        "Lost my black leather bifold wallet near the Main Canteen billing counter during lunch break.",
      category: "Accessories",
      location: "Main Canteen",
      date: daysAgo(2),
      imageUrl: "/seed-images/wallet.jpg",
      contactPreference: "BOTH",
    },
    {
      user: priya._id,
      type: "FOUND",
      title: "Found black leather wallet in canteen",
      description:
        "Found a black leather wallet on a table inside the Main Canteen after lunch.",
      category: "Accessories",
      location: "Main Canteen",
      date: daysAgo(1),
      imageUrl: "/seed-images/wallet.jpg",
      contactPreference: "EMAIL",
    },

    // Pair 2: Casio scientific calculator in Block B
    {
      user: priya._id,
      type: "LOST",
      title: "Casio fx-991EX scientific calculator",
      description:
        "Silver and black Casio fx-991EX calculator left on bench in Block B Room 204.",
      category: "Electronics",
      location: "Block B Room 204",
      date: daysAgo(4),
      imageUrl: "/seed-images/calculator.jpg",
      contactPreference: "EMAIL",
    },
    {
      user: rohan._id,
      type: "FOUND",
      title: "Casio scientific calculator found in Block B",
      description:
        "Picked up a silver Casio fx-991EX calculator from Block B classroom desk.",
      category: "Electronics",
      location: "Block B",
      date: daysAgo(3),
      imageUrl: "/seed-images/calculator.jpg",
      contactPreference: "PHONE",
    },

    // Pair 3: Milton blue steel water bottle in Library
    {
      user: rohan._id,
      type: "LOST",
      title: "Blue Milton steel water bottle",
      description:
        "1 litre dark blue Milton insulated steel bottle with a small dent near the base, left in Library reading hall.",
      category: "Bottle & Lunchbox",
      location: "Central Library",
      date: daysAgo(5),
      imageUrl: "/seed-images/bottle.jpg",
      contactPreference: "BOTH",
    },
    {
      user: aarav._id,
      type: "FOUND",
      title: "Found blue Milton bottle in Library",
      description:
        "Dark blue Milton steel water bottle found on the 2nd floor table of Central Library.",
      category: "Bottle & Lunchbox",
      location: "Central Library 2nd Floor",
      date: daysAgo(4),
      imageUrl: "/seed-images/bottle.jpg",
      contactPreference: "EMAIL",
    },

    // Pair 4: Dell laptop charger in Seminar Hall
    {
      user: aarav._id,
      type: "LOST",
      title: "Dell 65W USB-C laptop charger",
      description:
        "Black Dell 65W USB-C power adapter left plugged in near the front row of Seminar Hall.",
      category: "Electronics",
      location: "Seminar Hall",
      date: daysAgo(6),
      imageUrl: "/seed-images/charger.jpg",
      contactPreference: "EMAIL",
    },
    {
      user: rohan._id,
      type: "FOUND",
      title: "Black Dell USB-C charger found",
      description:
        "Found a Dell 65W laptop charger near the projector desk in Seminar Hall.",
      category: "Electronics",
      location: "Seminar Hall",
      date: daysAgo(5),
      imageUrl: "/seed-images/charger.jpg",
      contactPreference: "BOTH",
    },

    // Standalone posts (should not falsely match the pairs above)
    {
      user: priya._id,
      type: "LOST",
      title: "Student ID card - Priya Nair",
      description:
        "College ID card with blue lanyard dropped somewhere between Hostel Gate and Block A.",
      category: "ID Card",
      location: "Block A Walkway",
      date: daysAgo(3),
      imageUrl: "/seed-images/id-card.jpg",
      contactPreference: "BOTH",
    },
    {
      user: rohan._id,
      type: "FOUND",
      title: "Spiral Data Structures notebook",
      description:
        "Blue Classmate spiral notebook with handwritten DSA notes found in Auditorium.",
      category: "Books & Notes",
      location: "Auditorium",
      date: daysAgo(7),
      imageUrl: "/seed-images/notebook.jpg",
      contactPreference: "EMAIL",
    },
    {
      user: aarav._id,
      type: "FOUND",
      title: "Silver keychain with two keys",
      description:
        "Keychain with two small room keys and a red tag found near the Basketball Court.",
      category: "Keys",
      location: "Basketball Court",
      date: daysAgo(2),
      imageUrl: "/seed-images/keys.jpg",
      contactPreference: "PHONE",
    },
    {
      user: priya._id,
      type: "LOST",
      title: "Navy blue Wildcraft backpack",
      description:
        "Navy Wildcraft bag containing lab coat and geometry box left at Bus Bay.",
      category: "Bags",
      location: "Campus Bus Bay",
      date: daysAgo(1),
      imageUrl: "/seed-images/backpack.jpg",
      contactPreference: "BOTH",
      comments: [
        {
          user: rohan._id,
          text: "Saw a navy backpack near the Bus Bay shelter bench around 4:30 PM.",
        },
      ],
    },
    // Reunited / Resolved showcase post
    {
      user: aarav._id,
      type: "FOUND",
      title: "Black umbrella near Library steps",
      description:
        "Foldable black umbrella returned to its owner via Campus Radar.",
      category: "Other",
      customCategory: "Umbrella",
      location: "Central Library",
      date: daysAgo(8),
      status: "RESOLVED",
      contactPreference: "EMAIL",
    },
  ];

  // Use Post.create one-by-one or as array so pre("save") generates keywords
  await Post.create(samplePosts);

  console.log(`Seeded ${users.length} users and ${samplePosts.length} posts.`);
  await mongoose.connection.close();
}

seedDatabase().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
