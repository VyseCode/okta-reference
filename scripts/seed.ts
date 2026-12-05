import mongoose from "mongoose";
import { ApplicationModel } from "../src/models/Application";
import { GroupModel } from "../src/models/Group";
import { PolicyModel } from "../src/models/Policy";
import { SystemLogModel } from "../src/models/SystemLog";
import { UserModel } from "../src/models/User";
import { connectDb } from "../src/lib/db";

const users = [
  ["Jordan", "Davis", "jordan.davis@acme.example", "Engineering", "Software Engineer", "active"],
  ["Riley", "Kim", "riley.kim@acme.example", "Product", "Product Designer", "active"],
  ["Alex", "Morgan", "alex.morgan@acme.example", "IT", "Identity Administrator", "active"],
  ["Sam", "Chen", "sam.chen@acme.example", "Finance", "Finance Manager", "active"],
  ["Taylor", "Brooks", "taylor.brooks@acme.example", "People", "People Partner", "active"],
  ["Morgan", "Patel", "morgan.patel@acme.example", "Engineering", "Platform Engineer", "active"],
  ["Casey", "Nguyen", "casey.nguyen@acme.example", "Sales", "Account Executive", "active"],
  ["Avery", "Johnson", "avery.johnson@acme.example", "Marketing", "Marketing Lead", "active"],
  ["Jamie", "Rivera", "jamie.rivera@acme.example", "Customer Success", "CS Manager", "active"],
  ["Quinn", "Wilson", "quinn.wilson@acme.example", "Engineering", "Security Engineer", "active"],
  ["Drew", "Thomas", "drew.thomas@acme.example", "Finance", "Financial Analyst", "active"],
  ["Skyler", "Reed", "skyler.reed@acme.example", "IT", "IT Support Specialist", "suspended"],
] as const;

const applications = [
  ["Slack", "Collaboration", "Team communication and collaboration", "SAML 2.0", "active"],
  ["Google Workspace", "Productivity", "Email, calendar, and productivity suite", "SAML 2.0", "active"],
  ["Salesforce", "Sales", "Customer relationship management", "SAML 2.0", "active"],
  ["GitHub", "Engineering", "Code hosting and developer collaboration", "OIDC", "active"],
  ["Notion", "Productivity", "Connected workspace for notes and docs", "SAML 2.0", "active"],
  ["Figma", "Engineering", "Collaborative interface design", "SAML 2.0", "active"],
  ["Zoom", "Collaboration", "Video conferencing and meetings", "SAML 2.0", "active"],
  ["AWS Console", "Infrastructure", "Cloud infrastructure management", "SAML 2.0", "inactive"],
  ["Workday", "HR", "Human capital management", "Bookmark", "active"],
] as const;

const groups = [
  {
    name: "All Employees",
    description: "Everyone in the Acme Workforce organization",
    type: "okta",
    emails: users.slice(0, 11).map((user) => user[2]),
  },
  {
    name: "Engineering",
    description: "Product engineering and platform teams",
    type: "okta",
    emails: ["jordan.davis@acme.example", "morgan.patel@acme.example", "quinn.wilson@acme.example"],
  },
  {
    name: "Finance",
    description: "Finance team members with access to financial tools",
    type: "okta",
    emails: ["sam.chen@acme.example", "drew.thomas@acme.example"],
  },
  {
    name: "Salesforce Users",
    description: "Users provisioned to Salesforce",
    type: "app",
    emails: ["casey.nguyen@acme.example", "jamie.rivera@acme.example", "sam.chen@acme.example"],
  },
  {
    name: "IT Administrators",
    description: "Identity and endpoint administrators",
    type: "okta",
    emails: ["alex.morgan@acme.example", "quinn.wilson@acme.example"],
  },
] as const;

const policies = [
  {
    name: "Default Sign On Policy",
    type: "sign_on",
    description: "Baseline access requirements for all workforce applications.",
    enabled: true,
    priority: 1,
    rules: [
      {
        id: "signon-untrusted",
        name: "Untrusted network",
        summary: "Require an additional factor when a sign-in comes from an untrusted network.",
        action: "require_mfa",
        enabled: true,
        priority: 1,
      },
      {
        id: "signon-admin",
        name: "Administrator access",
        summary: "Require an additional factor for administrator accounts.",
        action: "require_mfa",
        enabled: true,
        priority: 2,
      },
      {
        id: "signon-default",
        name: "Default access",
        summary: "Allow access for users who satisfy the configured conditions.",
        action: "allow",
        enabled: true,
        priority: 10,
      },
    ],
  },
  {
    name: "MFA Enrollment Policy",
    type: "mfa",
    description: "Authenticator enrollment requirements for workforce members.",
    enabled: true,
    priority: 2,
    rules: [
      {
        id: "mfa-required",
        name: "Enrollment required",
        summary: "Ask active employees to enroll at least one supported factor.",
        action: "require_mfa",
        enabled: true,
        priority: 1,
      },
      {
        id: "mfa-grace",
        name: "Enrollment grace period",
        summary: "Allow a short setup window for new users.",
        action: "allow",
        enabled: true,
        priority: 2,
      },
    ],
  },
  {
    name: "High Assurance Applications",
    type: "sign_on",
    description: "Stronger access checks for sensitive business applications.",
    enabled: true,
    priority: 3,
    rules: [
      {
        id: "high-assurance-mfa",
        name: "Step-up verification",
        summary: "Require a phishing-resistant factor for finance and infrastructure apps.",
        action: "require_mfa",
        enabled: true,
        priority: 1,
      },
    ],
  },
  {
    name: "Legacy Application Access",
    type: "sign_on",
    description: "A disabled example policy retained for reference.",
    enabled: false,
    priority: 9,
    rules: [
      {
        id: "legacy-deny",
        name: "Restrict legacy access",
        summary: "Block sign-in to legacy applications outside approved groups.",
        action: "deny",
        enabled: false,
        priority: 1,
      },
    ],
  },
] as const;

const logEvents = [
  ["user.authentication.sso", "Jordan Davis", "jordan.davis@acme.example", "User single sign-on", "Slack", "application", "success", "info", "User signed in to Slack using the local simulation."],
  ["user.authentication.sso", "Riley Kim", "riley.kim@acme.example", "User single sign-on", "Google Workspace", "application", "success", "info", "User signed in to Google Workspace using the local simulation."],
  ["user.mfa.factor.activate", "Riley Kim", "riley.kim@acme.example", "Authenticator enrolled", "Okta Verify", "user", "success", "info", "A simulated authenticator enrollment was recorded."],
  ["group.user_membership.add", "Alex Morgan", "alex.morgan@acme.example", "Group membership added", "Finance", "group", "success", "info", "Added a member to the Finance group."],
  ["application.lifecycle.activate", "Alex Morgan", "alex.morgan@acme.example", "Application activated", "GitHub", "application", "success", "info", "Enabled the local GitHub application integration."],
  ["user.account.update_profile", "Alex Morgan", "alex.morgan@acme.example", "User profile updated", "Sam Chen", "user", "success", "info", "Updated profile attributes for a demo user."],
  ["policy.lifecycle.update", "Alex Morgan", "alex.morgan@acme.example", "Policy rule updated", "Default Sign On Policy", "policy", "success", "info", "Updated a simulated sign-on rule."],
  ["user.authentication.sso", "Casey Nguyen", "casey.nguyen@acme.example", "User single sign-on", "Salesforce", "application", "failure", "warning", "Simulated access was denied by a policy rule."],
  ["user.account.create", "Alex Morgan", "alex.morgan@acme.example", "User created", "Taylor Brooks", "user", "success", "info", "Created a new user in the local directory."],
  ["group.lifecycle.create", "Alex Morgan", "alex.morgan@acme.example", "Group created", "IT Administrators", "group", "success", "info", "Created a directory group."],
  ["user.authentication.sso", "Morgan Patel", "morgan.patel@acme.example", "User single sign-on", "GitHub", "application", "success", "info", "User signed in to GitHub using the local simulation."],
  ["user.account.suspend", "Alex Morgan", "alex.morgan@acme.example", "User suspended", "Skyler Reed", "user", "success", "warning", "Suspended a demo user account."],
  ["application.lifecycle.update", "Alex Morgan", "alex.morgan@acme.example", "Application updated", "Figma", "application", "success", "info", "Updated the local application catalog record."],
  ["policy.lifecycle.activate", "Alex Morgan", "alex.morgan@acme.example", "Policy activated", "MFA Enrollment Policy", "policy", "success", "info", "Enabled the simulated MFA enrollment policy."],
  ["user.authentication.sso", "Drew Thomas", "drew.thomas@acme.example", "User single sign-on", "Workday", "application", "success", "info", "User signed in to Workday using the local simulation."],
] as const;

async function seed() {
  await connectDb();
  await Promise.all([
    UserModel.init(),
    ApplicationModel.init(),
    GroupModel.init(),
    PolicyModel.init(),
    SystemLogModel.init(),
  ]);

  for (const [firstName, lastName, email, department, title, status] of users) {
    await UserModel.findOneAndUpdate(
      { email },
      {
        $setOnInsert: {
          firstName,
          lastName,
          email,
          department,
          title,
          status,
          source: "Okta",
          lastLoginAt: new Date(Date.now() - Math.floor(Math.random() * 8) * 86_400_000),
        },
      },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
    );
  }

  for (const [name, category, description, signOnMethod, status] of applications) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    await ApplicationModel.findOneAndUpdate(
      { slug },
      {
        $setOnInsert: {
          name,
          slug,
          category,
          description,
          signOnMethod,
          status,
          launchUrl: "",
          assignmentCount: Math.floor(Math.random() * 240) + 35,
        },
      },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
    );
  }

  const allUsers = await UserModel.find({}, { _id: 1, email: 1 }).lean();
  const userIdsByEmail = new Map(allUsers.map((user) => [user.email, user._id]));
  for (const group of groups) {
    const members = group.emails
      .map((email) => userIdsByEmail.get(email))
      .filter((id): id is NonNullable<typeof id> => Boolean(id));
    await GroupModel.findOneAndUpdate(
      { name: group.name },
      {
        $setOnInsert: {
          name: group.name,
          description: group.description,
          type: group.type,
          members,
        },
      },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
    );
  }

  for (const policy of policies) {
    await PolicyModel.findOneAndUpdate(
      { name: policy.name, type: policy.type },
      { $setOnInsert: policy },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
    );
  }

  const now = Date.now();
  for (const [index, event] of logEvents.entries()) {
    const [eventType, actor, actorEmail, title, target, targetType, outcome, severity, description] =
      event;
    await SystemLogModel.findOneAndUpdate(
      { eventKey: `seed-${index + 1}` },
      {
        $setOnInsert: {
          eventKey: `seed-${index + 1}`,
          actor,
          actorEmail,
          eventType,
          target,
          targetType,
          outcome,
          severity,
          description: `${title}. ${description}`,
          published: new Date(now - (index + 2) * 17 * 60_000),
          clientIp: "127.0.0.1",
        },
      },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true },
    );
  }

  const counts = {
    users: await UserModel.countDocuments(),
    applications: await ApplicationModel.countDocuments(),
    groups: await GroupModel.countDocuments(),
    policies: await PolicyModel.countDocuments(),
    logs: await SystemLogModel.countDocuments(),
  };
  console.log("Okta reference data ready:", JSON.stringify(counts));
}

seed()
  .catch((error: unknown) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
