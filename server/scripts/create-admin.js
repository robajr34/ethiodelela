import path from "node:path";
import { fileURLToPath } from "node:url";
import readline from "node:readline/promises";
import { z } from "zod";
import { connectDB, disconnectDB } from "../src/configs/db.js";
import User from "../src/features/users/user.model.js";
import userRepo from "../src/features/users/user.repository.js";
import { hashPassword } from "../src/utils/password.js";

export const createAdminInputSchema = z.object({
  firstName: z
    .string("First name is required.")
    .trim()
    .min(2, "First name must be at least 2 characters.")
    .max(50, "First name cannot exceed 50 characters."),
  lastName: z
    .string("Last name is required.")
    .trim()
    .min(2, "Last name must be at least 2 characters.")
    .max(50, "Last name cannot exceed 50 characters."),
  email: z
    .string("Email is required.")
    .trim()
    .email("Invalid email address.")
    .max(100, "Email cannot exceed 100 characters.")
    .transform((val) => val.toLowerCase()),
  password: z
    .string("Password is required.")
    .min(8, "Password must be at least 8 characters.")
    .max(72, "Password cannot exceed 72 characters."),
});

const promptHiddenPassword = (promptText) => {
  if (!process.stdin.isTTY) {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    return rl.question(promptText).finally(() => rl.close());
  }

  return new Promise((resolve, reject) => {
    process.stdout.write(promptText);
    const stdin = process.stdin;
    const wasRaw = stdin.isRaw;
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");

    let password = "";

    const cleanup = () => {
      stdin.removeListener("data", onData);
      stdin.setRawMode(Boolean(wasRaw));
      stdin.pause();
    };

    const onData = (chunk) => {
      for (const ch of chunk) {
        if (ch === "\u0003") {
          cleanup();
          process.stdout.write("\n");
          reject(new Error("Admin creation cancelled by user."));
          return;
        }

        if (ch === "\r" || ch === "\n") {
          cleanup();
          process.stdout.write("\n");
          resolve(password);
          return;
        }

        if (ch === "\u0008" || ch === "\u007f") {
          if (password.length > 0) {
            password = password.slice(0, -1);
          }
          continue;
        }

        password += ch;
      }
    };

    stdin.on("data", onData);
  });
};

/**
 * Validates input, checks single-admin uniqueness, hashes password, and inserts the permanent admin.
 * Safe against concurrent executions via MongoDB's unique partial index on `role: "admin"`.
 */
export const provisionAdmin = async (input) => {
  await User.syncIndexes();

  const existingAdmin = await userRepo.findAdmin();
  if (existingAdmin) {
    const err = new Error("An administrator account already exists.");
    err.code = "ADMIN_ALREADY_EXISTS";
    throw err;
  }

  const parsed = createAdminInputSchema.safeParse(input);
  if (!parsed.success) {
    const messages = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    const err = new Error(`Validation failed: ${messages}`);
    err.code = "VALIDATION_ERROR";
    throw err;
  }

  const hashedPassword = await hashPassword(parsed.data.password);

  try {
    return await userRepo.createAdmin({
      firstName: parsed.data.firstName,
      lastName: parsed.data.lastName,
      email: parsed.data.email,
      password: hashedPassword,
    });
  } catch (err) {
    if (err?.code === 11000) {
      const dupErr = new Error(
        "An administrator account already exists (unique constraint)."
      );
      dupErr.code = "ADMIN_ALREADY_EXISTS";
      throw dupErr;
    }
    throw err;
  }
};

const runCli = async () => {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  try {
    await connectDB();
    await User.syncIndexes();

    const existingAdmin = await userRepo.findAdmin();
    if (existingAdmin) {
      console.error(
        `Aborted: An administrator account (${existingAdmin.email}) already exists.`
      );
      process.exitCode = 1;
      return;
    }

    const firstName = await rl.question("First name: ");
    const lastName = await rl.question("Last name: ");
    const email = await rl.question("Email: ");
    rl.close();

    const password = await promptHiddenPassword("Password (hidden): ");

    const admin = await provisionAdmin({
      firstName,
      lastName,
      email,
      password,
    });

    console.log(
      `Admin account provisioned successfully: ${admin.email} (id: ${admin._id})`
    );
  } catch (err) {
    console.error(`Error creating admin: ${err.message}`);
    process.exitCode = 1;
  } finally {
    rl.close();
    await disconnectDB();
  }
};

const isDirectExecution =
  process.argv[1] &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  runCli();
}
