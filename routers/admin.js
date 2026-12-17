const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync.js");
const { isAdmin } = require("../middleware.js");
const adminController = require("../controllers/admin.js");

router.use(isAdmin);
router.get("", wrapAsync(adminController.dashboard));
router.get("/users", wrapAsync(adminController.users));
router.delete("/users/:userId", wrapAsync(adminController.deleteUser));
router.get("/listings", wrapAsync(adminController.listings));
router.delete("/listings/:listingId", wrapAsync(adminController.deleteListing));
router.get("/reviews", wrapAsync(adminController.reviews));
router.delete("/reviews/:reviewId", wrapAsync(adminController.deleteReview));

module.exports = router;
