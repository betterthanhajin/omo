const file = process.env.OMO_GUESTBOOK_FILE || ".data/guestbook.json";
const target =
  process.env.VERCEL !== "1"
    ? "local"
    : process.env.VERCEL_ENV === "production"
      ? "production"
      : "preview";
const prefix = "omo/" + target + "/";
const deviceOnly =
  target !== "local" &&
  !(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
const articleFile = process.env.OMO_EDITOR_FILE || ".data/articles.json";
const editorGrant = articleFile + ".admin";
const editorGrantKey = prefix + "editor-v1.json";
const localGrant = file + ".admin";
const grantKey = prefix + "moderator-v1.json";
const duration = 15 * 60_000;

module.exports = {
  file,
  articleFile,
  editorGrant,
  editorGrantKey,
  target,
  prefix,
  deviceOnly,
  grantKey,
  localGrant,
  duration,
};
