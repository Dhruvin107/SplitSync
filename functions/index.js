const { onRequest } = require("firebase-functions/v2/https");
const { setGlobalOptions } = require("firebase-functions");
const logger = require("firebase-functions/logger");
const admin = require("firebase-admin");

// Initialize Firebase Admin SDK
if (!admin.apps.length) {
  admin.initializeApp();
}

setGlobalOptions({ maxInstances: 10, region: "us-central1" });

/**
 * SplitSync Account & Data Deletion Cloud Function
 * Handles user deletion requests securely without exposing admin credentials.
 */
exports.requestAccountDeletion = onRequest({ cors: true }, async (req, res) => {
  // Only accept POST
  if (req.method !== "POST") {
    res.status(405).json({ success: false, error: "Method Not Allowed. Use POST." });
    return;
  }

  const { email, reason, confirmation, autoDelete } = req.body || {};

  if (!email || typeof email !== "string" || !email.includes("@")) {
    res.status(400).json({ success: false, error: "A valid email address is required." });
    return;
  }

  if (!confirmation) {
    res.status(400).json({ success: false, error: "Confirmation checkbox must be agreed." });
    return;
  }

  const normalizedEmail = email.trim().toLowerCase();
  const ticketId = "DEL-" + Date.now().toString(36).toUpperCase() + "-" + Math.random().toString(36).substring(2, 6).toUpperCase();
  const db = admin.database();

  try {
    let authUser = null;
    try {
      authUser = await admin.auth().getUserByEmail(normalizedEmail);
    } catch (authErr) {
      if (authErr.code !== "auth/user-not-found") {
        logger.error("Error looking up user by email:", authErr);
      }
    }

    const requestRecord = {
      ticketId,
      email: normalizedEmail,
      reason: reason || "User requested deletion",
      status: "PENDING_REVIEW",
      requestedAt: new Date().toISOString(),
      userExists: !!authUser,
      uid: authUser ? authUser.uid : null,
      source: "Web Deletion Portal"
    };

    // Save deletion ticket to Realtime Database
    await db.ref(`Account_Deletion_Requests/${ticketId}`).set(requestRecord);
    logger.info(`Recorded account deletion ticket: ${ticketId} for ${normalizedEmail}`);

    // If autoDelete flag is enabled and user exists, execute complete purge
    if (autoDelete && authUser) {
      const uid = authUser.uid;

      // 1. Clean up from teams
      const teamsSnap = await db.ref("Team_Details").once("value");
      if (teamsSnap.exists()) {
        const teams = teamsSnap.val();
        for (const [teamCode, teamData] of Object.entries(teams)) {
          if (teamData.Members && teamData.Members[uid]) {
            await db.ref(`Team_Details/${teamCode}/Members/${uid}`).remove();
          }
          // Remove expenses authored by this user
          if (teamData.Expenses) {
            for (const [expId, exp] of Object.entries(teamData.Expenses)) {
              if (exp.AddedByUid === uid) {
                await db.ref(`Team_Details/${teamCode}/Expenses/${expId}`).remove();
              }
            }
          }
          // If team is left with no members and creator was this user, delete team
          const remainingMembers = Object.keys(teamData.Members || {}).filter((m) => m !== uid);
          if (remainingMembers.length === 0 && teamData.CreatorUid === uid) {
            await db.ref(`Team_Details/${teamCode}`).remove();
          }
        }
      }

      // 2. Remove profile from User_Registration
      await db.ref(`User_Registration/${uid}`).remove();

      // 3. Delete from Firebase Authentication
      await admin.auth().deleteUser(uid);

      // 4. Update request ticket status
      await db.ref(`Account_Deletion_Requests/${ticketId}`).update({
        status: "COMPLETED",
        completedAt: new Date().toISOString()
      });

      logger.info(`Successfully deleted user ${uid} and associated data.`);

      res.status(200).json({
        success: true,
        ticketId,
        status: "COMPLETED",
        message: "Account and associated data have been permanently deleted."
      });
      return;
    }

    // Standard administrative review request
    res.status(200).json({
      success: true,
      ticketId,
      status: "PENDING_REVIEW",
      message: "Deletion request submitted successfully. Our team will process this within 48-72 hours."
    });
  } catch (error) {
    logger.error("Error processing account deletion request:", error);
    res.status(500).json({
      success: false,
      error: "Internal error processing deletion request. Please contact dhruvinkapadiya218@gmail.com directly."
    });
  }
});
