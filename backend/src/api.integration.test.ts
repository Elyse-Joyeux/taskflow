import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import type { Express } from "express";
import type { Pool } from "pg";
import { createHash, randomBytes } from "crypto";

// Throwaway passwords for the accounts these tests create. They are made fresh
// on each run, so no password-like value is kept in the repository.
const testPassword = () => `T${randomBytes(9).toString("base64url")}7`;

const enabled = Boolean(process.env.TEST_DATABASE_URL && process.env.JWT_SECRET);

describe.skipIf(!enabled)("core authenticated workflows", () => {
  let app: Express;
  let pool: Pool;
  const stamp = `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`;
  const aliceEmail = `alice-${stamp}@braidwork.test`;
  const bobEmail = `bob-${stamp}@braidwork.test`;
  const password = testPassword();
  const wrongPassword = testPassword();
  const adult = "1990-04-12";
  let aliceToken = "";
  let bobToken = "";
  let bobId = "";
  let workspaceId = "";
  let otherWorkspaceId = "";
  let projectId = "";
  let taskId = "";

  beforeAll(async () => {
    const mod = await import("./index.js");
    await mod.initDb();
    app = mod.app;
    pool = mod.pool;
  });

  afterAll(async () => {
    if (!pool) return;
    const createdUsers = await pool.query<{ id: string }>(
      "SELECT id FROM users WHERE email LIKE $1",
      [`%${stamp}@braidwork.test`],
    );
    const ids = createdUsers.rows.map((user) => user.id);
    await pool.query("DELETE FROM concerns WHERE email LIKE $1", [`%${stamp}@braidwork.test`]);
    if (ids.length) {
      await pool.query("DELETE FROM workspaces WHERE owner_id=ANY($1::uuid[])", [ids]);
      await pool.query("DELETE FROM users WHERE id=ANY($1::uuid[])", [ids]);
    }
  });

  it("registers users into isolated personal workspaces", async () => {
    const alice = await request(app).post("/api/register").send({
      birth_date: adult,
      email: aliceEmail,
      password,
      name: "Alice",
    });
    const bob = await request(app).post("/api/register").send({
      birth_date: adult,
      email: bobEmail,
      password,
      name: "Bob",
    });
    expect(alice.status).toBe(201);
    expect(bob.status).toBe(201);
    expect(alice.body.user.id).toBeTruthy();
    expect(alice.body).not.toHaveProperty("password_hash");
    aliceToken = alice.body.token;
    bobToken = bob.body.token;
    bobId = bob.body.user.id;
    workspaceId = alice.body.workspace.id;
    otherWorkspaceId = bob.body.workspace.id;
    expect(workspaceId).toBeTruthy();
    expect(workspaceId).not.toBe(otherWorkspaceId);

    const login = await request(app).post("/api/login").send({
      email: aliceEmail,
      password,
    });
    expect(login.status).toBe(200);
    expect(login.body.token).toBeTruthy();
    const rejected = await request(app).post("/api/login").send({
      email: aliceEmail,
      password: wrongPassword,
    });
    expect(rejected.status).toBe(401);
  });

  it("lets authorized members create projects and tasks", async () => {
    const project = await request(app)
      .post("/api/projects")
      .set("Authorization", `Bearer ${aliceToken}`)
      .set("X-Workspace-Id", workspaceId)
      .send({ name: "Launch site", workspace_id: workspaceId });
    expect(project.status).toBe(201);
    projectId = project.body.id;
    const bypass = await request(app)
      .post(`/api/projects/${projectId}/tasks`)
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ title: "Skip workflow", status: "done" });
    expect(bypass.status).toBe(400);
    const task = await request(app)
      .post(`/api/projects/${projectId}/tasks`)
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ title: "Write homepage copy", status: "todo" });
    expect(task.status).toBe(201);
    taskId = task.body.id;
  });

  it("blocks other users from another workspace project", async () => {
    const peek = await request(app)
      .get(`/api/projects/${projectId}`)
      .set("Authorization", `Bearer ${bobToken}`);
    expect(peek.status).toBe(404);
    const taskPeek = await request(app)
      .patch(`/api/tasks/${taskId}`)
      .set("Authorization", `Bearer ${bobToken}`)
      .send({ title: "Unauthorized change" });
    expect(taskPeek.status).toBe(404);
    const dashboard = await request(app)
      .get(`/api/workspaces/${workspaceId}/dashboard`)
      .set("Authorization", `Bearer ${bobToken}`);
    expect(dashboard.status).toBe(404);
    const isolatedSearch = await request(app)
      .get("/api/search")
      .query({ q: "homepage" })
      .set("Authorization", `Bearer ${bobToken}`)
      .set("X-Workspace-Id", otherWorkspaceId);
    expect(isolatedSearch.status).toBe(200);
    expect(isolatedSearch.body).toHaveLength(0);
  });

  it("moves tasks only through the validated workflow", async () => {
    const skipped = await request(app)
      .patch(`/api/tasks/${taskId}`)
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ status: "done" });
    expect(skipped.status).toBe(400);
    const started = await request(app)
      .patch(`/api/tasks/${taskId}`)
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ status: "in_progress" });
    expect(started.status).toBe(200);
    expect(started.body.status).toBe("in_progress");
  });

  it("counts finished tasks in the analytics completion trend", async () => {
    const created = await request(app)
      .post(`/api/projects/${projectId}/tasks`)
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ title: "Ship the pricing page", status: "todo" });
    expect(created.status).toBe(201);
    for (const status of ["in_progress", "in_review", "done"]) {
      const moved = await request(app)
        .patch(`/api/tasks/${created.body.id}`)
        .set("Authorization", `Bearer ${aliceToken}`)
        .send({ status });
      expect(moved.status).toBe(200);
    }
    const analytics = await request(app)
      .get(`/api/workspaces/${workspaceId}/analytics`)
      .set("Authorization", `Bearer ${aliceToken}`);
    expect(analytics.status).toBe(200);
    const total = analytics.body.completion_trend.reduce((sum: number, day: { count: number }) => sum + day.count, 0);
    expect(total).toBeGreaterThanOrEqual(1);
  });

  it("searches and dashboards from live database rows", async () => {
    const search = await request(app)
      .get("/api/search")
      .query({ q: "homepage", workspace_id: workspaceId })
      .set("Authorization", `Bearer ${aliceToken}`)
      .set("X-Workspace-Id", workspaceId);
    expect(search.status).toBe(200);
    expect(search.body.some((row: { id: string }) => row.id === taskId)).toBe(true);
    const dashboard = await request(app)
      .get(`/api/workspaces/${workspaceId}/dashboard`)
      .set("Authorization", `Bearer ${aliceToken}`);
    expect(dashboard.status).toBe(200);
    expect(dashboard.body.stats.task_count).toBeGreaterThan(0);
    expect(dashboard.body.stats.project_count).toBeGreaterThan(0);
  });

  it("notifies a newly added teammate", async () => {
    const added = await request(app)
      .post(`/api/projects/${projectId}/members`)
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ email: bobEmail });
    expect(added.status).toBe(201);
    const notes = await request(app)
      .get("/api/notifications")
      .set("Authorization", `Bearer ${bobToken}`);
    expect(notes.status).toBe(200);
    expect(notes.body.some((item: { message: string }) => item.message.includes("Launch site"))).toBe(true);
    const visible = await request(app)
      .get(`/api/projects/${projectId}`)
      .set("Authorization", `Bearer ${bobToken}`);
    expect(visible.status).toBe(200);
  });

  it("supports project community updates, replies, and reactions", async () => {
    const post = await request(app)
      .post("/api/community/posts")
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ project_id: projectId, body: "Launch checklist is ready" });
    expect(post.status).toBe(201);

    const reply = await request(app)
      .post(`/api/community/posts/${post.body.id}/replies`)
      .set("Authorization", `Bearer ${bobToken}`)
      .send({ body: "Thanks, I will review it" });
    expect(reply.status).toBe(201);

    const reaction = await request(app)
      .post(`/api/community/posts/${post.body.id}/reactions`)
      .set("Authorization", `Bearer ${bobToken}`)
      .send({ enabled: true });
    expect(reaction.status).toBe(200);
    expect(reaction.body.reaction_count).toBe(1);

    const feed = await request(app)
      .get("/api/community")
      .set("Authorization", `Bearer ${aliceToken}`)
      .set("X-Workspace-Id", workspaceId);
    expect(feed.status).toBe(200);
    expect(feed.body.posts[0].reply_count).toBe(1);
  });

  it("keeps read-only project members from changing tasks", async () => {
    const role = await request(app)
      .patch(`/api/projects/${projectId}/members/${bobId}`)
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ role: "viewer" });
    expect(role.status).toBe(200);
    const update = await request(app)
      .patch(`/api/tasks/${taskId}`)
      .set("Authorization", `Bearer ${bobToken}`)
      .send({ title: "Viewer edit" });
    expect(update.status).toBe(403);
  });

  it("returns dashboard overview, activity and workload for the workspace", async () => {
    const dashboard = await request(app)
      .get(`/api/workspaces/${workspaceId}/dashboard`)
      .set("Authorization", `Bearer ${aliceToken}`);
    expect(dashboard.status).toBe(200);
    expect(dashboard.body.overview).toHaveProperty("avg_cycle_days");
    expect(dashboard.body.overview).toHaveProperty("at_risk_projects");
    expect(Array.isArray(dashboard.body.activity.hourly)).toBe(true);
    expect(dashboard.body.activity.member_count).toBeGreaterThanOrEqual(1);
    const names = dashboard.body.workload.map((row: { display_name: string }) => row.display_name);
    expect(names).toContain("Alice");

    // Bob joined this workspace when he was added to a project, so use a brand-new user.
    const carol = await request(app).post("/api/register").send({
      birth_date: adult,
      email: `carol-${stamp}@braidwork.test`,
      password,
      name: "Carol",
    });
    expect(carol.status).toBe(201);
    const outsider = await request(app)
      .get(`/api/workspaces/${workspaceId}/dashboard`)
      .set("Authorization", `Bearer ${carol.body.token}`);
    expect(outsider.status).toBe(404);
  });

  it("rejects weak passwords at sign-up", async () => {
    const weak = await request(app).post("/api/register").send({
      birth_date: adult,
      email: `weak-${stamp}@braidwork.test`,
      password: "x".repeat(12), // letters only, no number
      name: "Weak",
    });
    expect(weak.status).toBe(400);
    expect(weak.body.error).toMatch(/letter and one number/);
  });

  it("revokes every session when signing out everywhere", async () => {
    const second = await request(app).post("/api/login").send({ email: aliceEmail, password, remember: true });
    expect(second.status).toBe(200);
    expect(second.body.expires_in).toBe(30 * 24 * 60 * 60);
    expect(second.body.user.email).toBe(aliceEmail);

    const out = await request(app).post("/api/logout-all").set("Authorization", `Bearer ${second.body.token}`);
    expect(out.status).toBe(200);
    const stale = await request(app).get("/api/me").set("Authorization", `Bearer ${aliceToken}`);
    expect(stale.status).toBe(401);

    const fresh = await request(app).post("/api/login").send({ email: aliceEmail, password });
    expect(fresh.status).toBe(200);
    aliceToken = fresh.body.token;
    const me = await request(app).get("/api/me").set("Authorization", `Bearer ${aliceToken}`);
    expect(me.status).toBe(200);
  });

  it("locks an account after repeated failed sign-ins", async () => {
    for (let attempt = 0; attempt < 5; attempt++) {
      const failed = await request(app).post("/api/login").send({ email: bobEmail, password: wrongPassword });
      expect(failed.status).toBe(401);
    }
    const locked = await request(app).post("/api/login").send({ email: bobEmail, password });
    expect(locked.status).toBe(429);
    expect(locked.body.error).toMatch(/Too many failed sign-in attempts/);
  });

  it("records the terms version when someone signs up", async () => {
    const row = await pool.query("SELECT terms_version, terms_accepted_at FROM users WHERE email=$1", [aliceEmail]);
    expect(row.rows[0].terms_version).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(row.rows[0].terms_accepted_at).toBeTruthy();
  });

  it("accepts concern reports with or without a session", async () => {
    const report = {
      category: "abuse",
      email: `reporter-${stamp}@braidwork.test`,
      subject: "Spam comments on a shared project",
      details: "Someone keeps posting links to an unrelated site in our task comments.",
      link: "https://example.com/projects/1",
    };
    const anonymous = await request(app).post("/api/concerns").send(report);
    expect(anonymous.status).toBe(201);
    expect(anonymous.body.reference).toMatch(/^BW-[0-9A-F]{8}$/);

    const signedIn = await request(app)
      .post("/api/concerns")
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ ...report, category: "privacy", email: aliceEmail, link: "" });
    expect(signedIn.status).toBe(201);
    const saved = await pool.query("SELECT user_id, category, link FROM concerns WHERE reference=$1", [signedIn.body.reference]);
    expect(saved.rows[0].user_id).toBeTruthy();
    expect(saved.rows[0].category).toBe("privacy");
    expect(saved.rows[0].link).toBeNull();

    const tooShort = await request(app).post("/api/concerns").send({ ...report, details: "Too short" });
    expect(tooShort.status).toBe(400);
    const badCategory = await request(app).post("/api/concerns").send({ ...report, category: "billing" });
    expect(badCategory.status).toBe(400);
    const badLink = await request(app).post("/api/concerns").send({ ...report, link: "javascript:alert(1)" });
    expect(badLink.status).toBe(400);
  });

  it("checks age at sign-up without keeping the date of birth", async () => {
    const young = new Date();
    young.setUTCFullYear(young.getUTCFullYear() - 12);
    const child = await request(app).post("/api/register").send({
      birth_date: young.toISOString().slice(0, 10),
      email: `child-${stamp}@braidwork.test`,
      password,
      name: "Child",
    });
    expect(child.status).toBe(403);
    expect(child.body.code).toBe("under_age");
    const missing = await request(app).post("/api/register").send({
      email: `nodate-${stamp}@braidwork.test`,
      password,
      name: "No date",
    });
    expect(missing.status).toBe(400);
    const created = await pool.query("SELECT count(*)::int AS n FROM users WHERE email IN ($1,$2)", [
      `child-${stamp}@braidwork.test`,
      `nodate-${stamp}@braidwork.test`,
    ]);
    expect(created.rows[0].n).toBe(0);

    const row = await pool.query("SELECT age_confirmed_at FROM users WHERE email=$1", [aliceEmail]);
    expect(row.rows[0].age_confirmed_at).toBeTruthy();
    const columns = await pool.query("SELECT column_name FROM information_schema.columns WHERE table_name='users'");
    expect(columns.rows.map((c: { column_name: string }) => c.column_name).some((name: string) => /birth/.test(name))).toBe(false);
  });

  it("asks existing accounts to accept new terms and confirm their age", async () => {
    await pool.query("UPDATE users SET terms_version='2000-01-01', age_confirmed_at=NULL WHERE email=$1", [aliceEmail]);
    const before = await request(app).get("/api/me").set("Authorization", `Bearer ${aliceToken}`);
    expect(before.body.needs_terms).toBe(true);
    expect(before.body.needs_age).toBe(true);

    const accept = (body: object) =>
      request(app).post("/api/me/accept-terms").set("Authorization", `Bearer ${aliceToken}`).send(body);
    expect((await accept({ birth_date: adult })).status).toBe(400);
    expect((await accept({ accept: true })).status).toBe(400);
    const young = await accept({ accept: true, birth_date: `${new Date().getUTCFullYear() - 10}-01-01` });
    expect(young.status).toBe(403);
    expect(young.body.code).toBe("under_age");
    expect((await accept({ accept: true, birth_date: adult })).status).toBe(200);

    const after = await request(app).get("/api/me").set("Authorization", `Bearer ${aliceToken}`);
    expect(after.body.needs_terms).toBe(false);
    expect(after.body.needs_age).toBe(false);
  });

  it("exports the signed-in person's data as a file", async () => {
    const file = await request(app).get("/api/me/export").set("Authorization", `Bearer ${aliceToken}`);
    expect(file.status).toBe(200);
    expect(file.headers["content-disposition"]).toMatch(/attachment; filename="braidwork-data-\d{4}-\d{2}-\d{2}\.json"/);
    expect(file.body.account.email).toBe(aliceEmail);
    expect(Array.isArray(file.body.tasks)).toBe(true);
    expect(file.body.workspaces.length).toBeGreaterThanOrEqual(1);
    expect(file.text).not.toContain("password_hash");
  });

  it("hands a workspace over and deletes accounts without orphaning shared work", async () => {
    const join = async (name: string) => {
      const res = await request(app).post("/api/register").send({
        birth_date: adult,
        email: `${name.toLowerCase()}-${stamp}@braidwork.test`,
        password,
        name,
      });
      expect(res.status).toBe(201);
      return { token: res.body.token as string, id: res.body.user.id as string, workspace: res.body.workspace.id as string };
    };
    const dave = await join("Dave");
    const erin = await join("Erin");
    const asDave = (r: request.Test) => r.set("Authorization", `Bearer ${dave.token}`);
    const asErin = (r: request.Test) => r.set("Authorization", `Bearer ${erin.token}`);

    expect((await asDave(request(app).post(`/api/workspaces/${dave.workspace}/members`)).send({ email: `erin-${stamp}@braidwork.test`, role: "member" })).status).toBe(201);
    const daveProject = await asDave(request(app).post("/api/projects").set("X-Workspace-Id", dave.workspace)).send({ name: "Only Dave", workspace_id: dave.workspace });
    expect(daveProject.status).toBe(201);

    expect((await asErin(request(app).post(`/api/workspaces/${dave.workspace}/transfer`)).send({ user_id: erin.id })).status).toBe(403);
    expect((await asDave(request(app).post(`/api/workspaces/${dave.workspace}/transfer`)).send({ user_id: bobId })).status).toBe(400);
    expect((await asDave(request(app).post(`/api/workspaces/${dave.workspace}/transfer`)).send({ user_id: erin.id })).status).toBe(200);
    const roles = await pool.query("SELECT user_id, role FROM workspace_members WHERE workspace_id=$1", [dave.workspace]);
    const roleOf = (id: string) => roles.rows.find((r: { user_id: string }) => r.user_id === id)?.role;
    expect(roleOf(erin.id)).toBe("owner");
    expect(roleOf(dave.id)).toBe("admin");

    expect((await asErin(request(app).delete("/api/me")).send({ password: wrongPassword })).status).toBe(400);
    const blocked = await asErin(request(app).delete("/api/me")).send({ password });
    expect(blocked.status).toBe(409);
    expect(blocked.body.workspaces.map((w: { id: string }) => w.id)).toContain(dave.workspace);

    expect((await asDave(request(app).delete("/api/me")).send({ password })).status).toBe(200);
    expect((await request(app).post("/api/login").send({ email: `dave-${stamp}@braidwork.test`, password })).status).toBe(401);
    expect((await pool.query("SELECT 1 FROM projects WHERE id=$1", [daveProject.body.id])).rowCount).toBe(0);
    expect((await pool.query("SELECT 1 FROM workspaces WHERE id=$1", [dave.workspace])).rowCount).toBe(1);

    expect((await asErin(request(app).delete("/api/me")).send({ password })).status).toBe(200);
    expect((await pool.query("SELECT 1 FROM workspaces WHERE owner_id=$1", [erin.id])).rowCount).toBe(0);
  });
  it("lets only workspace owners and admins bring new people into a workspace", async () => {
    const frankEmail = `frank-${stamp}@braidwork.test`;
    const frank = await request(app).post("/api/register").send({ birth_date: adult, email: frankEmail, password, name: "Frank" });
    expect(frank.status).toBe(201);
    // Bob is a plain member of Alice's workspace, so he can start a project there...
    const bobProject = await request(app)
      .post("/api/projects")
      .set("Authorization", `Bearer ${bobToken}`)
      .set("X-Workspace-Id", workspaceId)
      .send({ name: "Side project", workspace_id: workspaceId });
    expect(bobProject.status).toBe(201);
    // ...but can't use it to pull an outsider into the workspace.
    const outsider = await request(app)
      .post(`/api/projects/${bobProject.body.id}/members`)
      .set("Authorization", `Bearer ${bobToken}`)
      .send({ email: frankEmail });
    expect(outsider.status).toBe(403);
    const joined = await pool.query("SELECT 1 FROM workspace_members WHERE workspace_id=$1 AND user_id=$2", [workspaceId, frank.body.user.id]);
    expect(joined.rowCount).toBe(0);
    const teammate = await request(app)
      .post(`/api/projects/${bobProject.body.id}/members`)
      .set("Authorization", `Bearer ${bobToken}`)
      .send({ email: aliceEmail });
    expect(teammate.status).toBe(201);
  });

  it("previews invite links and rejects malformed invite tokens", async () => {
    const link = await request(app)
      .post(`/api/workspaces/${workspaceId}/invites`)
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ role: "member" });
    expect(link.status).toBe(201);
    const token = String(link.body.invite_url).split("wsinvite=")[1];
    const preview = await request(app).get(`/api/workspace-invites/${token}`).set("Authorization", `Bearer ${bobToken}`);
    expect(preview.status).toBe(200);
    expect(preview.body).toMatchObject({ invited_by: "Alice", role: "member" });
    const smuggled = await request(app)
      .post(`/api/workspace-invites/${encodeURIComponent("../../api/logout-all?")}/accept`)
      .set("Authorization", `Bearer ${bobToken}`);
    expect(smuggled.status).toBe(404);
    expect((await request(app).get("/api/invites/not-a-token").set("Authorization", `Bearer ${bobToken}`)).status).toBe(404);
  });

  it("checks access before storing an upload and serves files by attachment id", async () => {
    const fs = await import("fs");
    const path = await import("path");
    const dir = process.env.UPLOADS_DIR ?? path.resolve(process.cwd(), "uploads");
    const before = fs.readdirSync(dir).length;
    const file = { filename: "launch-notes.txt", contentType: "text/plain" };
    const viewer = await request(app)
      .post(`/api/tasks/${taskId}/attachments`)
      .set("Authorization", `Bearer ${bobToken}`)
      .attach("file", Buffer.from("viewer upload"), file);
    expect(viewer.status).toBe(403);
    const missing = await request(app)
      .post("/api/tasks/00000000-0000-4000-8000-000000000000/attachments")
      .set("Authorization", `Bearer ${aliceToken}`)
      .attach("file", Buffer.from("no task"), file);
    expect(missing.status).toBe(404);
    expect(fs.readdirSync(dir).length).toBe(before);

    const uploaded = await request(app)
      .post(`/api/tasks/${taskId}/attachments`)
      .set("Authorization", `Bearer ${aliceToken}`)
      .attach("file", Buffer.from("launch notes"), file);
    expect(uploaded.status).toBe(201);
    expect(uploaded.body).not.toHaveProperty("stored_name");
    const download = await request(app).get(`/uploads/${uploaded.body.id}`).set("Authorization", `Bearer ${aliceToken}`);
    expect(download.status).toBe(200);
    expect(download.text).toBe("launch notes");
    expect(download.headers["content-disposition"]).toContain("launch-notes.txt");
    expect((await request(app).delete(`/api/attachments/${uploaded.body.id}`).set("Authorization", `Bearer ${aliceToken}`)).status).toBe(200);
    expect(fs.readdirSync(dir).length).toBe(before);
  });

  it("stops spreadsheet apps from running formulas in the CSV export", async () => {
    const task = await request(app)
      .post(`/api/projects/${projectId}/tasks`)
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ title: '=HYPERLINK("https://example.com","x")', status: "todo" });
    expect(task.status).toBe(201);
    const csv = await request(app)
      .get(`/api/workspaces/${workspaceId}/export/tasks.csv`)
      .set("Authorization", `Bearer ${aliceToken}`);
    expect(csv.status).toBe(200);
    expect(csv.text).toContain(`"'=HYPERLINK(""https://example.com"",""x"")"`);
  });

  it("stops accepting reset codes after five wrong tries", async () => {
    const hash = (value: string) => createHash("sha256").update(value).digest("hex");
    const email = `frank-${stamp}@braidwork.test`;
    const user = (await pool.query("SELECT id FROM users WHERE email=$1", [email])).rows[0];
    const newPassword = testPassword();
    const addCode = (attempts: number) =>
      pool.query(
        "INSERT INTO password_resets(user_id,token_hash,otp_hash,attempts,expires_at) VALUES($1,$2,$3,$4,now()+interval '30 minutes')",
        [user.id, hash(randomBytes(16).toString("hex")), hash("424242"), attempts],
      );
    await addCode(4);
    const reset = (otp: string) => request(app).post("/api/password/reset").send({ email, otp, password: newPassword });
    expect((await reset("111111")).status).toBe(400);
    expect((await reset("424242")).status).toBe(400); // the fifth wrong try used up the code
    await pool.query("DELETE FROM password_resets WHERE user_id=$1", [user.id]);
    await addCode(0);
    expect((await reset("424242")).status).toBe(200);
    expect((await request(app).post("/api/login").send({ email, password: newPassword })).status).toBe(200);
  });
  it("asks new accounts to name their workspace after sign-up", async () => {
    const email = `grace-${stamp}@braidwork.test`;
    const signup = await request(app).post("/api/register").send({ birth_date: adult, email, password, name: "Grace" });
    expect(signup.status).toBe(201);
    expect(signup.body.needs_workspace_name).toBe(true);
    const asGrace = (r: request.Test) => r.set("Authorization", `Bearer ${signup.body.token}`);
    expect((await asGrace(request(app).get("/api/me"))).body.needs_workspace_name).toBe(true);

    expect((await asGrace(request(app).post("/api/onboarding/workspace")).send({ name: " x " })).status).toBe(400);
    const named = await asGrace(request(app).post("/api/onboarding/workspace")).send({ name: "  Northwind   Design " });
    expect(named.status).toBe(200);
    expect(named.body).toMatchObject({ id: signup.body.workspace.id, name: "Northwind Design" });
    expect((await asGrace(request(app).get("/api/me"))).body.needs_workspace_name).toBe(false);

    // The step only works once; later changes need the password.
    expect((await asGrace(request(app).post("/api/onboarding/workspace")).send({ name: "Something else" })).status).toBe(409);
    const login = await request(app).post("/api/login").send({ email, password });
    expect(login.body.needs_workspace_name).toBe(false);
  });

  it("lets people who sign up from an invite skip the naming step", async () => {
    const link = await request(app)
      .post(`/api/workspaces/${workspaceId}/invites`)
      .set("Authorization", `Bearer ${aliceToken}`)
      .send({ role: "member" });
    const token = String(link.body.invite_url).split("wsinvite=")[1];
    const signup = await request(app)
      .post("/api/register")
      .send({ birth_date: adult, email: `hank-${stamp}@braidwork.test`, password, name: "Hank", joining_by_invite: true });
    expect(signup.status).toBe(201);
    expect(signup.body.workspace).toBeNull();
    const asHank = (r: request.Test) => r.set("Authorization", `Bearer ${signup.body.token}`);
    expect((await asHank(request(app).post(`/api/workspace-invites/${token}/accept`))).status).toBe(200);
    expect((await asHank(request(app).get("/api/me"))).body.needs_workspace_name).toBe(false);
    const workspaces = await asHank(request(app).get("/api/workspaces"));
    expect(workspaces.body.map((w: { id: string }) => w.id)).toEqual([workspaceId]);
  });

  it("asks for the password before renaming a workspace", async () => {
    const rename = (token: string, body: Record<string, unknown>) =>
      request(app).patch(`/api/workspaces/${workspaceId}`).set("Authorization", `Bearer ${token}`).send(body);
    const noPassword = await rename(aliceToken, { name: "Launch Crew" });
    expect(noPassword.status).toBe(400);
    expect(noPassword.body.code).toBe("password_required");
    const wrong = await rename(aliceToken, { name: "Launch Crew", password: wrongPassword });
    expect(wrong.status).toBe(400);
    expect(wrong.body.code).toBe("wrong_password");
    expect((await rename(bobToken, { name: "Launch Crew", password })).status).toBe(403);
    expect((await rename(aliceToken, { name: "L", password })).status).toBe(400);

    const renamed = await rename(aliceToken, { name: "Launch Crew", password });
    expect(renamed.status).toBe(200);
    expect(renamed.body.name).toBe("Launch Crew");
    const notes = await request(app).get("/api/notifications").set("Authorization", `Bearer ${bobToken}`);
    expect(notes.body.some((n: { message: string }) => n.message.includes('renamed the workspace') && n.message.includes('"Launch Crew"'))).toBe(true);
  });
});
