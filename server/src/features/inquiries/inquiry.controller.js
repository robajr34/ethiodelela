import sendResponse from "../../utils/apiResponse.js";
import inquiryService from "./inquiry.service.js";

const inquiryController = {
  async createInquiry(req, res, next) {
    try {
      const inquiry = await inquiryService.createInquiry(req.body);
      return sendResponse(res, 201, "Inquiry submitted successfully.", inquiry);
    } catch (err) {
      return next(err);
    }
  },

  async getInquiries(req, res, next) {
    try {
      const query = req.validated?.query ?? req.query;
      const result = await inquiryService.getInquiries(query);
      return sendResponse(res, 200, "Inquiries retrieved successfully.", result);
    } catch (err) {
      return next(err);
    }
  },

  async getInquiryById(req, res, next) {
    try {
      const { inquiryId } = req.params;
      const inquiry = await inquiryService.getInquiryById(inquiryId);
      return sendResponse(res, 200, "Inquiry retrieved successfully.", inquiry);
    } catch (err) {
      return next(err);
    }
  },

  async updateInquiryStatus(req, res, next) {
    try {
      const { inquiryId } = req.params;
      const { status } = req.body;
      const inquiry = await inquiryService.updateInquiryStatus(inquiryId, status);
      return sendResponse(
        res,
        200,
        "Inquiry status updated successfully.",
        inquiry,
      );
    } catch (err) {
      return next(err);
    }
  },

  async deleteInquiry(req, res, next) {
    try {
      const { inquiryId } = req.params;
      await inquiryService.deleteInquiry(inquiryId);
      return sendResponse(res, 200, "Inquiry deleted successfully.", null);
    } catch (err) {
      return next(err);
    }
  },
};

export default inquiryController;
