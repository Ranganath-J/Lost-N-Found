const test = require("node:test");
const assert = require("node:assert/strict");
const { tokenize, scoreMatch, findMatches } = require("../utils/matcher");

test("tokenize normalizes case, punctuation, stop words, and trailing plural s", () => {
  const tokens = tokenize("Lost my Black Leather Wallets near the Canteen!");
  assert.deepEqual(tokens, ["black", "leather", "wallet", "canteen"]);
});

test("high score for matching lost and found black wallet pair", () => {
  const lostPost = {
    _id: "1",
    type: "LOST",
    title: "Black leather wallet near canteen",
    description: "Lost a black leather wallet with college ID inside",
    category: "Accessories",
    location: "Main Canteen",
    date: new Date("2026-12-05"),
  };

  const foundPost = {
    _id: "2",
    type: "FOUND",
    title: "Found a black wallet in canteen",
    description: "Black leather wallet found near canteen tables",
    category: "Accessories",
    location: "Canteen",
    date: new Date("2026-12-06"),
  };

  const result = scoreMatch(lostPost, foundPost);
  assert.ok(result.score >= 60, `Expected high score, got ${result.score}`);
  assert.ok(result.reasons.includes("Same category"));
});

test("low score for unrelated bottle vs wallet pair", () => {
  const lostPost = {
    _id: "1",
    type: "LOST",
    title: "Black leather wallet",
    description: "Lost black leather wallet with cash",
    category: "Accessories",
    location: "Block A",
    date: new Date("2026-12-05"),
  };

  const unrelatedPost = {
    _id: "3",
    type: "FOUND",
    title: "Blue water bottle",
    description: "Milton steel blue bottle found in library",
    category: "Bottle & Lunchbox",
    location: "Library",
    date: new Date("2026-12-05"),
  };

  const result = scoreMatch(lostPost, unrelatedPost);
  assert.ok(result.score < 25, `Expected score < 25, got ${result.score}`);
});

test("findMatches returns only matches above threshold sorted descending", () => {
  const source = {
    _id: "1",
    type: "LOST",
    title: "Casio scientific calculator",
    description: "Silver Casio fx-991EX calculator left in lab 2",
    category: "Electronics",
    location: "Block B Lab 2",
    date: new Date("2026-12-04"),
  };

  const candidates = [
    {
      _id: "2",
      type: "FOUND",
      title: "Blue umbrella",
      description: "Found a blue umbrella near gate",
      category: "Other",
      location: "Main Gate",
      date: new Date("2026-12-04"),
    },
    {
      _id: "3",
      type: "FOUND",
      title: "Casio fx-991EX calculator found",
      description: "Silver Casio scientific calculator picked up from Block B lab",
      category: "Electronics",
      location: "Block B",
      date: new Date("2026-12-04"),
    },
  ];

  const matches = findMatches(source, candidates);
  assert.equal(matches.length, 1);
  assert.equal(matches[0].post._id, "3");
  assert.ok(matches[0].score >= 50);
});
