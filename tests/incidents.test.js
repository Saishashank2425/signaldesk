import { before, after, test } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import request from "supertest";
import { app, Incident } from "../app.js";

const api = request(app);
const path = "/api/incidents";
const sample = { title: "Checkout timed out", service: "Payments", priority: "High" };
const ids = [];

before(async () => {
  await mongoose.connect("mongodb://127.0.0.1:27017/signaldesk_test");
});

after(async () => {
  await Incident.deleteMany({ _id: { $in: ids } });
  await mongoose.disconnect();
});

async function report() {
  const { body } = await api.post(path).send(sample).expect(201);
  ids.push(body._id);
  return body;
}

test("new incidents start open and appear in the list", async () => {
  const incident = await report();
  assert.equal(incident.status, "Open");
  const list = await api.get(path).expect(200);
  assert.ok(list.body.some(item => item._id === incident._id));
});

test("rejects empty titles and unsupported priorities", async () => {
  await api.post(path).send({ ...sample, title: "  " }).expect(400);
  await api.post(path).send({ ...sample, priority: "urgent" }).expect(400);
});

test("requires investigation and a fix before resolution", async () => {
  const incident = await report();
  const url = path + "/" + incident._id;
  await api.patch(url).send({ status: "Resolved", resolution: "Fixed" }).expect(409);
  await api.patch(url).send({ status: "Investigating" }).expect(200);
  await api.patch(url).send({ status: "Resolved", resolution: " " }).expect(400);
  await api.patch(url).send({ status: "Resolved", resolution: "Restarted worker" }).expect(200);
  const saved = await Incident.findById(incident._id);
  assert.equal(saved.resolution, "Restarted worker");
  assert.equal(saved.status, "Resolved");
  await api.patch(url).send({ status: "Open" }).expect(409);
});

test("distinguishes malformed IDs from missing incidents", async () => {
  await api.patch(path + "/bad-id").expect(400);
  await api.patch(path + "/" + new mongoose.Types.ObjectId()).expect(404);
});
