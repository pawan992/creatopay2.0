const { initializeApp } = require('firebase-admin/app');

initializeApp();

const { toggleVote } = require('./src/voting');
const { moderateArtwork, deleteArtwork, resolveReport } = require('./src/moderation');
const { createChallenge, updateChallenge, deleteChallenge } = require('./src/challenges');
const { setUserDisabledStatus, getAdminOverview } = require('./src/users');

exports.toggleVote = toggleVote;
exports.moderateArtwork = moderateArtwork;
exports.deleteArtwork = deleteArtwork;
exports.resolveReport = resolveReport;
exports.createChallenge = createChallenge;
exports.updateChallenge = updateChallenge;
exports.deleteChallenge = deleteChallenge;
exports.setUserDisabledStatus = setUserDisabledStatus;
exports.getAdminOverview = getAdminOverview;