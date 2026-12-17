const User = require("../models/user.js");
const Listing = require("../models/listing.js");
const Review = require("../models/review.js");

module.exports.dashboard = async (req, res) => {
    const [usersCount, listingsCount, reviewsCount, recentListings] = await Promise.all([
        User.countDocuments(),
        Listing.countDocuments(),
        Review.countDocuments(),
        Listing.find({}).sort({ _id: -1 }).limit(5).populate("owner", "username email")
    ]);
    res.render("admin/dashboard.ejs", { usersCount, listingsCount, reviewsCount, recentListings });
};

module.exports.users = async (req, res) => {
    const users = await User.find({}).sort({ username: 1 });
    res.render("admin/users.ejs", { users, adminEmail: (process.env.ADMIN_EMAIL || "").trim().toLowerCase() });
};

module.exports.deleteUser = async (req, res) => {
    const user = await User.findById(req.params.userId);
    if (!user) {
        req.flash("error", "User not found.");
        return res.redirect("/admin/users");
    }
    const adminEmail = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
    if ((user.email || "").trim().toLowerCase() === adminEmail) {
        req.flash("error", "You cannot delete the configured admin account.");
        return res.redirect("/admin/users");
    }
    // Remove listings and their associated reviews through the listing model middleware.
    const userListings = await Listing.find({ owner: user._id }).select("_id");
    for (const listing of userListings) {
        await Listing.findByIdAndDelete(listing._id);
    }
    await Review.deleteMany({ author: user._id });
    await User.findByIdAndDelete(user._id);
    req.flash("success", "User and their listings/reviews were deleted.");
    res.redirect("/admin/users");
};

module.exports.listings = async (req, res) => {
    const listings = await Listing.find({}).sort({ _id: -1 }).populate("owner", "username email");
    res.render("admin/listings.ejs", { listings });
};

module.exports.deleteListing = async (req, res) => {
    const listing = await Listing.findByIdAndDelete(req.params.listingId);
    if (!listing) req.flash("error", "Listing not found.");
    else req.flash("success", "Listing deleted.");
    res.redirect("/admin/listings");
};

module.exports.reviews = async (req, res) => {
    const reviews = await Review.find({}).sort({ createdAt: -1 })
        .populate("author", "username email");
    const listings = await Listing.find({ reviews: { $in: reviews.map(r => r._id) } }).select("title reviews");
    const titleByReviewId = {};
    for (const listing of listings) {
        for (const reviewId of listing.reviews) titleByReviewId[String(reviewId)] = listing.title;
    }
    res.render("admin/reviews.ejs", { reviews, titleByReviewId });
};

module.exports.deleteReview = async (req, res) => {
    const review = await Review.findByIdAndDelete(req.params.reviewId);
    if (!review) {
        req.flash("error", "Review not found.");
        return res.redirect("/admin/reviews");
    }
    await Listing.updateMany({ reviews: review._id }, { $pull: { reviews: review._id } });
    req.flash("success", "Review deleted.");
    res.redirect("/admin/reviews");
};
