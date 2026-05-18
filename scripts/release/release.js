/* eslint-disable @typescript-eslint/no-require-imports */
/* eslint-disable no-console */
const { execSync } = require("child_process")

function exec(command) {
  return execSync(command, { encoding: "utf-8" }).trim()
}

function validateBranch() {
  console.log("🔍 Checking current branch...\n")

  const currentBranch = exec("git rev-parse --abbrev-ref HEAD")

  if (currentBranch !== "staging") {
    console.error("❌ ERROR: Must be on staging branch to create a release")
    console.error(`   Current branch: ${currentBranch}`)
    console.error("   Please checkout staging first: git checkout staging")
    process.exit(1)
  }

  console.log("✅ On staging branch\n")
}

function validateStaging() {
  console.log("🔍 Validating against staging...\n")

  // Fetch latest
  exec("git fetch origin staging")

  const currentCommit = exec("git rev-parse HEAD")
  const stagingCommit = exec("git rev-parse origin/staging")

  // Check if staging is ancestor of current commit
  const isAncestor = exec(
    `git merge-base --is-ancestor ${stagingCommit} ${currentCommit} && echo "yes" || echo "no"`
  )

  if (!isAncestor.includes("yes")) {
    console.error("❌ ERROR: Current commit is behind staging")
    console.error("   Please pull latest changes from staging first")
    process.exit(1)
  }

  console.log("✅ Validation passed\n")
}

function validateNewCommits() {
  console.log("🔍 Checking for new commits...\n")

  try {
    // Get the latest tag
    const latestTag = exec(
      "git describe --tags --abbrev=0 2>/dev/null || echo ''"
    )

    if (!latestTag) {
      console.log("ℹ️  No previous tags found, proceeding with first release\n")
      return
    }

    // Count commits since the latest tag
    const commitCount = exec(`git rev-list ${latestTag}..HEAD --count`)

    if (commitCount === "0") {
      console.error("❌ ERROR: No new commits since last tag")
      console.error(`   Latest tag: ${latestTag}`)
      console.error(
        "   Please make at least one commit before creating a release"
      )
      process.exit(1)
    }

    console.log(`✅ Found ${commitCount} new commit(s) since ${latestTag}\n`)
  } catch (error) {
    console.error("❌ ERROR: Failed to check for new commits")
    console.error(error.message)
    process.exit(1)
  }
}

function release(type = "patch") {
  validateBranch()
  validateStaging()
  validateNewCommits()

  console.log(`📦 Creating ${type} release...\n`)

  // Run standard-version
  const releaseArg = type === "patch" ? "" : `--release-as ${type}`
  exec(`npx standard-version ${releaseArg}`, { stdio: "inherit" })

  // Push with tags
  console.log("\n⬆️  Pushing to remote...")
  exec("git push --follow-tags origin staging", { stdio: "inherit" })

  const newVersion = require("../../package.json").version
  console.log(`\n🚀 Release v${newVersion} successful!`)
}

const releaseType = process.argv[2] || "patch"
if (!["patch", "minor", "major"].includes(releaseType)) {
  console.error("Usage: npm run release [patch|minor|major]")
  process.exit(1)
}

release(releaseType)
