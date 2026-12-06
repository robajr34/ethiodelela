import bcrypt from "bcryptjs";

export const hashPassword = async (p) => {
  const hashedPassword = await bcrypt.hash(p, 12);
  return hashedPassword;
};

export const comparePassword = async (password, hashedPassword) => {
  const isMatch = await bcrypt.compare(password, hashedPassword);
  return isMatch;
};
