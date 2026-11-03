/* Starter email templates. Placeholders:
 *   {{name}}   customer name   (picked from "Dear <name>," if already typed, else asked)
 *   {{order}}  "order ID 12345" when an order ID is entered, otherwise "your order"
 *   {{agent}}  your name / team name (set once in the extension popup)
 *   any other {{key}} (ticket, suborder, date, amount, ...) becomes an extra field in the form; left blank it shows as [key] so it is obvious what to fill in.
 * A template may carry its own "greeting" (e.g. "Hi Team,") instead of "Dear <name>,".
 * Greeting ("Dear <name>,") and sign-off are added automatically from the options in the panel.
 * These are starter drafts - please review them against Snapdeal's approved macros and edit
 * them from the extension's "Manage templates" page before wider use.
 */
(function (root) {
  "use strict";
  const T = [
    // ---------------- Official Snapdeal macros (wording as used by the team; spelling/grammar slips corrected) ----------------
    ["off-info-images-date", "Info needed - delivered product images and date", "Info request", "Thank you for reaching out to the Snapdeal support team. We are pleased to help you resolve your concern as soon as possible.\n\nIn the hope of doing the same for your ticket {{ticket}}, we request you to kindly share the following information:\n\n- Images of the delivered product\n- Date of delivery\n\nThanks for your information.\n\nBest regards,\nSnapdeal"],
    ["off-docs-received", "Documents received - will get back with resolution", "Info request", "Thank you for providing us the {{documents}} with reference to your {{subject}}.\n\nWe would like to assure you that we will get back to you at the earliest with a resolution."],
    ["off-refund-forwarded", "Refund - account details forwarded to team", "Refund", "We would like to inform you that we have forwarded your account details to our team and they will get back to you at the earliest along with the refund processing details. We request you to bear with us in the interim.\n\nIf you require any further assistance, feel free to reply, and we'd be glad to help you."],
    ["off-address-updated", "Address updated", "Delivery", "We have updated your address details. Your item will now be delivered to the following address:\n\n{{address}}\n\nIf you require any further assistance, feel free to reply, and we'd be glad to help you."],
    ["off-prioritized", "Request prioritized - response in 24-48 hours", "General", "We have prioritized your request and assure you that you will receive a response within the next 24–48 hours. We sincerely apologize for the inconvenience caused. If you have any other questions or concerns, please reply to this email—we'll be glad to assist you.\n\nThanks,\nTeam Snapdeal"],
    ["off-feedback-appreciation", "Suggestion / feedback appreciated", "Feedback", "We love hearing from you. This is with reference to your email dated {{date}} regarding your {{feedbacktype}}. We at Snapdeal sincerely appreciate the time and effort you took to share your valuable {{feedbacktype}} and will certainly work on the same to take the necessary action. We always welcome suggestions from our customers, which can help us improve our services."],
    ["off-return-unable-pickup", "Return - unable to pick up despite attempts", "Return & Pickup", "This is regarding the return status of your item. We regret to inform you that despite multiple attempts, we have been unable to pick up the product you wish to return. Unfortunately, as we have not been able to retrieve the item through our courier partner, we are unable to proceed with your return request.\n\nWarm regards,\nTeam Snapdeal"],
    ["off-courier-receipt", "Courier receipt required to reimburse charges", "Refund", "Courier receipt is required to reimburse the courier charges.\n\nPlease reply with a scanned copy of the courier receipt. You can also upload it on the order details page using the 'Upload Courier Receipt' option. Click here to submit the bank details.\n\nYou can also submit the same from the 'Order' section. We will reimburse the amount as soon as we receive the courier receipt and bank details.\n\nThe amount will reflect within 4–7 business days."],
    ["off-bank-details", "Refund - bank details needed (cheque / passbook)", "Refund", "Thank you for reaching out to Snapdeal.\n\nWe are unable to process your refund of INR {{amount}} as your bank account details are not available in our records. To help us complete the refund process smoothly, we request you to kindly share either:\n\n- A cancelled cheque, or\n- A scanned copy of your passbook (with account holder's name, IFSC code, and account number clearly visible).\n\nOnce we receive and verify your NEFT bank details, we will immediately initiate your refund.\n\nWe truly regret the delay and appreciate your cooperation in resolving this at the earliest. Looking forward to your response.\n\nWarm regards,\nTeam Snapdeal"],
    ["off-delay-courier-investigation", "Delay - still investigating with courier", "Delivery", "We apologize for the delay in providing the resolution on your request. We are still investigating the case with our courier partner. We appreciate your cooperation and request your understanding while we work to resolve this as soon as possible. Rest assured, this is a very rare instance. Any inconvenience caused is regretted.\n\nIf you require any further assistance, we'd be glad to help you.\n\nThank you,\nTeam Snapdeal"],
    ["off-delivered-investigating", "Item marked delivered - investigating with courier", "Delivery", "We have checked our records and would like to inform you that your item has already been delivered by our courier on {{deliverydate}}. Since we value you as a customer, based on your request, we are investigating the case thoroughly with our courier partner. We request your understanding and patience in this regard as we are working to resolve the issue. Rest assured, this is a very rare instance and we will get back to you within 7–10 days.\n\nRegards,\nTeam Snapdeal"],
    ["off-refund-not-received", "Refund not received - bank statement needed", "Refund", "Thank you for reaching out to Snapdeal. I'm truly sorry to learn that you have still not received your refund, which was processed on {{refunddate}} from our end against UTR/ARN {{utr}}.\n\nTo investigate this further with your bank, may I kindly request you to share a copy of your bank account/card statement in PDF format covering the period from {{purchasedate}} till today?\n\nOnce I receive the statement, I will immediately check the status of your refund and ensure a quick resolution.\n\nWe sincerely regret the inconvenience caused and appreciate your cooperation. Looking forward to your response.\n\nWarm regards,\n{{agent}}\nTeam Snapdeal"],
    ["off-account-suspended-a", "Account suspended - internal checks (version A)", "Account", "While processing your request, we reviewed your account and identified certain transactions that did not pass our internal checks. We regret to inform you that, due to this, we are unable to complete your request and your account has been suspended.\n\nPlease note:\n\n- Active orders and claims linked to this account will not be processed.\n- You will not be able to initiate any new transactions.\n- We request you not to operate any other associated accounts or attempt to create a new one.\n\nWe understand this may cause inconvenience and sincerely apologize for the disruption. Thank you for your understanding and cooperation.\n\nWarm regards,\nTeam Snapdeal"],
    ["off-account-suspended-b", "Account suspended - internal validations (version B)", "Account", "While reviewing your request, we also carried out a check on your account and found certain transactions that did not pass our internal validations. We regret to inform you that, due to this, we will not be able to complete your request, and your account is being suspended.\n\nPlease note that:\n\n- Any active orders or claims linked to this account will not be processed.\n- You will also not be able to place new transactions.\n- We request you not to operate any other associated account or create a new one.\n\nWe understand this may cause inconvenience and sincerely regret the situation. Thank you for your understanding and cooperation.\n\nWarm regards,\nTeam Snapdeal"],
    ["off-cancel-pending-verification", "Cancellation - order pending verification", "Cancellation", "We have noted your cancellation request of the item. Your order is currently pending verification, due to which we are unable to cancel it. Kindly select the cancellation option if you get a verification call. We will send you an email and SMS once it is cancelled.\n\nIf you require any further assistance, feel free to reply, and we'd be glad to help you."],
    ["off-return-window-expired", "Return not accepted - 7-day window expired", "Return & Pickup", "We always strive to serve our customers in the best possible manner. However, we're truly sorry that we are unable to accept your return request for this item, as it was delivered on {{deliverydate}} and the 7-day return window has now expired.\n\nWe regret the inconvenience and appreciate your understanding in this matter.\n\nThank you,\nTeam Snapdeal"],
    ["off-returned-item-not-eligible", "Returned item received - refund/replacement not possible", "Return & Pickup", "We have received your returned item {{returncondition}}. As a result, we are unable to initiate a refund/replacement for your item. We will be sending your item back to you soon. On its dispatch to your original delivery address, you will receive an email along with the AWB tracking number and courier name. We regret any inconvenience this may cause. In case of any concern, please reply within the next 48 hours."],
    ["off-promo-code", "Promo code shared after call", "Promo", "As discussed during our telephonic conversation, please find your promo code below:\n\nPromo code: {{promo}}\nPromo code value: ₹{{promovalue}}\nValidity: 6 months from the date of issuance.\n\nPlease accept our sincere apologies for the inconvenience you have experienced. We hope this promo code helps make your next shopping experience with Snapdeal better.\n\nIf you have any further questions or concerns, please feel free to reply to this email. We will be happy to assist you.\n\nThank you for your understanding.\n\nRegards,\nTeam Snapdeal"],
    ["off-account-deleted", "Account permanently deleted - confirmation", "Account", "We have been trying to reach you at {{phone}} regarding your concern but have been unable to connect with you.\n\nWe would like to confirm that, as per your request, your Snapdeal account has been permanently deleted.\n\nRegistered email ID: {{email}}\nRegistered mobile number: {{mobile}}\n\nIf you require any further assistance, please feel free to reply to this email.\n\nThank you for being a part of Snapdeal.\n\nRegards,\nTeam Snapdeal"],
    ["off-delay-unreachable", "Delivery delay - unable to reach customer", "Delivery", "We have been trying to reach you at your registered contact number from {{phone}} regarding your concern but have been unable to connect with you.\n\nWe understand the inconvenience caused by the delay in delivering your order. Please be assured that we are actively working on your concern and will make every effort to get your order delivered as soon as possible.\n\nIf you have any further queries or require assistance, please feel free to reply to this email.\n\nThank you for your patience and understanding.\n\nRegards,\nTeam Snapdeal"],
    ["off-internal-assist", "Internal - assist with the below case", "Internal", "Please assist with the below case:\n\nSuborder: {{suborder}}\nTicket ID: {{ticket}}\nIssue: {{issue}}\nRequired action: {{action}}\n\nKindly review and update.\n\nRegards,\n{{agent}}", "Hi Team,"],
    ["off-return-not-picked", "Return status - pickup not yet completed", "Return & Pickup", "This is regarding the return status of your item. As per the latest update received from our courier partner and system records, the product has not yet been picked up.\n\nSince the pickup is not completed in our records, we are unable to process the return or refund request at this time.\n\nWe appreciate your understanding and request you to wait for further updates regarding the pickup.\n\nWarm regards,\nTeam Snapdeal"],
    ["off-unreachable-clarify", "Unable to reach - please clarify the issue", "Info request", "This is with reference to your {{item}}.\n\nWe have been trying to reach you from {{phone}} regarding your concern, however, we haven't been able to connect.\n\nTo assist you better, we would appreciate it if you could clarify the specific issue you are facing with the product. This will help us resolve your concern more efficiently.\n\nPlease feel free to reply to this email with any details or questions you may have.\n\nAlternatively, you can also connect with us through the 'Chat with us' option available on 'My Orders' in your Snapdeal app.\n\nThank you,\nTeam Snapdeal"],
    ["off-refund-initiated-ref", "Refund initiated - reference number", "Refund", "We have successfully initiated your refund for your suborder {{suborder}}.\n\nRefund amount: Rs. {{amount}} to your account.\n\nHere is the reference number, {{refno}}, as a confirmation of this transaction.\n\nRegards,\nTeam Snapdeal"],
    ["off-non-returnable-questions", "Non-returnable product - questions to understand the issue", "Return & Pickup", "We understand you have raised a concern regarding your order. As this product is non-returnable, we request your inputs to understand the issue better and guide you on the possible resolution.\n\nPlease reply to this email with answers to the questions below and attach photos/videos wherever applicable:\n\n- What specific issue are you facing with the product?\n- Did you notice the issue immediately upon delivery or after usage?\n- Was the product packaging sealed and intact at the time of delivery?\n- Please provide details on the product functionality.\n- Have you tried any basic troubleshooting (if applicable)?\n\nPlease attach (mandatory if the issue is visible):\n\n- Photos/videos clearly showing the issue with the product\n- Photos of the packaging and shipping label\n- Close-up of the affected area (if physical damage)\n\nOnce we receive the details, our investigation team will review and update you on the resolution.\n\nThank you for your cooperation.\n\nBest regards,\nSnapdeal\nCustomer Experience Team"],
    ["off-awaiting-details", "Awaiting the requested details", "Info request", "Greetings from Snapdeal.\n\nTo proceed with your recent request regarding your {{subject}}, we are awaiting the requested details.\n\nPlease provide the same at your earliest convenience. If you have any questions, feel free to reach out.\n\nThank you for your cooperation.\n\nThank you,\nTeam Snapdeal"],
    ["off-more-details", "More details needed - registered email/mobile, order, item", "Info request", "Thank you for contacting Snapdeal. To help us assist you more effectively, we would appreciate it if you could provide more specific details regarding your inquiry. Kindly reply to this email with the following information:\n\n- Registered email ID or mobile number\n- Order number / suborder number\n- Item name (for queries related to product information)\n\nIf you require any additional information or assistance, please feel free to contact us through the Help Center. We will be more than happy to help you. You can get your order related information in the 'My Order' section on our Snapdeal app/website.\n\nWe sincerely appreciate your patience and understanding and look forward to your response.\n\nThank you,\nTeam Snapdeal"],

    // ---------------- Refund ----------------
    ["refund-initiated", "Refund - initiated", "Refund",
`Thank you for contacting Snapdeal. We would like to inform you that the refund for {{order}} has been initiated.

The amount will reflect in your account as per your bank's processing timelines. If you do not see the amount after that, please share a bank statement of the relevant period along with your registered mobile number, and we will look into it further.

We appreciate your patience.`],
    ["refund-not-received", "Refund - not received, bank statement needed", "Refund",
`We are sorry to know that you have not yet received the refund for {{order}}.

To help us trace the amount, please reply to this email with a bank statement for the period in which the refund was due, with your name and account details visible. Once we receive it, we will check with the concerned team and update you at the earliest.

Thank you for your patience and cooperation.`],
    ["refund-snapdeal-credits", "Refund - Snapdeal credits explained", "Refund",
`We would like to inform you that your refund for {{order}} will be given as Snapdeal credits, which can be used on your next purchase on Snapdeal. No bank or UPI details are required for this.

If you would prefer a refund to your original payment method or bank account, please reply to this email and we will guide you with the next steps.`],
    ["failed-transaction", "Payment deducted, order not placed", "Refund",
`We are sorry for the trouble caused. We understand that the payment was deducted from your account but the order was not placed.

In such cases the amount is usually returned to your account automatically as per your bank's timelines. If you have not received it after that, please reply with a bank statement showing the deduction, and we will check it further for you.

Thank you for your patience.`],

    // ---------------- Images / documents ----------------
    ["images-general", "Images requested - general", "Images",
`Thank you for contacting Snapdeal. To proceed with your request for {{order}}, we request you to reply to this email with clear images of the product you have received. Please include the product, the packaging and the shipping label.

Please note that we will be able to process your request only after the images are received and validated.`],
    ["images-wrong", "Images requested - wrong product received", "Images",
`We are sorry to know that you have received a different product than the one you ordered for {{order}}.

To take this forward, please reply to this email with clear images of the product received, the packaging and the shipping label, along with the product you had ordered, if possible. We will review them and get back to you at the earliest.`],
    ["images-damaged", "Images requested - damaged or defective", "Images",
`We sincerely apologize that the product for {{order}} reached you in a damaged or defective condition.

Please reply to this email with clear images or a short video showing the damage or defect, the product label and the outer packaging. Once we receive and validate them, we will proceed with the next steps for you.`],
    ["more-details", "Request for more details", "Images",
`Thank you for reaching out to us. To assist you better with {{order}}, could you please share the following details by replying to this email:

1. Your registered mobile number or email address.
2. A short description of the issue you are facing.
3. Any images or screenshots that may help us understand the concern.

We will look into it as soon as we receive them.`],

    // ---------------- Return & pickup ----------------
    ["return-registered", "Return request registered", "Return & Pickup",
`We would like to inform you that your return request for {{order}} has been registered successfully. Our courier partner will contact you to pick up the product.

Please keep the product in its original packaging along with all accessories, tags and the invoice, and ensure that someone is available at the pickup address.`],
    ["pickup-reschedule", "Pickup not completed - rescheduled", "Return & Pickup",
`We are sorry that the pickup for {{order}} could not be completed. We have requested our courier partner to reschedule the pickup.

Please ensure that someone is available at the address and that the phone number registered with us is reachable. If the address or contact number needs to be updated, please reply to this email and we will help you.`],
    ["replacement-registered", "Replacement request registered", "Return & Pickup",
`We would like to inform you that your replacement request for {{order}} has been registered. Once the existing product is picked up and verified, the replacement will be processed as per the seller's policy.

We will keep you updated, and you can reply to this email if you need any help in the meantime.`],
    ["non-returnable", "Product is non-returnable", "Return & Pickup",
`We understand your concern regarding {{order}} and we apologize for the inconvenience caused.

The product comes under the non-returnable category as per the seller's return policy, so we are unable to register a return for it. If the product is damaged, defective or not as described, please reply with clear images of the product, the packaging and the label, and we will review your request.`],

    ["return-docs-needed", "Return - documents / images needed", "Return & Pickup",
`This is with reference to {{order}}. As per our telephonic conversation, we apologize for the dissatisfaction with your recent purchase. To assist you with the return process, please provide the following details promptly:

- Product - 2 to 3 images
- Snapdeal packaging
- Invoice copy

Once received, our team will promptly verify the details and proceed with your request. Looking forward to your prompt response.`],
    ["undertaking-form", "Undertaking form and documents required", "Return & Pickup",
`We understand that you are facing issues with the product delivered for {{order}}. To help us investigate this matter thoroughly, we request your cooperation.

Please download the attached undertaking form (available in both Hindi and English), fill in the required details, sign it, and send it back to us. Along with the form, kindly share clear snapshots of the following:

- 2-3 received product images taken from different angles.
- Outer and inner packaging showing the visible polybag serial/barcode number.
- Invoice.
- Government-issued ID proof containing both photo identity and address.

We request you to share the above documents within the next 72 hours to proceed with a detailed investigation.

Once we receive the complete information, we will ensure that a fair resolution is provided as per our Trust Pay Policy. We appreciate your patience and cooperation.`],
    ["pickup-arranged", "Unable to reach customer - pickup arranged", "Return & Pickup",
`We have been trying to reach you from {{phone}} regarding your concern, however, we haven't been able to connect.

We sincerely apologize for the inconvenience caused.

We have arranged a pickup for your return. {{courier}} will collect your package from your location within 48 hours.

Pickup details:
- Carrier: {{courier}}
- Package tracking number: {{tracking}}

Please note: keep your product ready in its original Snapdeal packaging. This ensures faster processing of your return.`],

    // ---------------- Delivery ----------------
    ["order-delayed", "Order delayed - apology", "Delivery",
`We sincerely apologize for the delay in the delivery of {{order}}. We have shared your concern with our logistics team and requested them to deliver the order at the earliest.

We will keep a close watch on it, and you can reply to this email for any further help.`],
    ["undelivered-reattempt", "Undelivered - re-attempt arranged", "Delivery",
`We are sorry that your order could not be delivered in the earlier attempt. We have requested our courier partner to re-attempt the delivery of {{order}}.

Please keep your phone reachable and ensure that someone is available at the delivery address. If the address needs any correction, please reply to this email at the earliest.`],

    // ---------------- Cancellation ----------------
    ["cancel-confirmed", "Cancellation confirmed", "Cancellation",
`We would like to inform you that {{order}} has been cancelled as requested. If you have already paid for it, the amount will be refunded as per the applicable timelines.

We hope to serve you again soon.`],
    ["cancel-not-possible", "Cancellation not possible - already shipped", "Cancellation",
`Thank you for contacting Snapdeal. As {{order}} has already been shipped, it can no longer be cancelled.

Once the order is delivered, you may raise a return request if the product is eligible under the return policy. Please reply to this email if you need any help with it.`],

    // ---------------- Escalation / follow-up ----------------
    ["escalated", "Concern escalated to the concerned team", "Escalation",
`We have escalated your concern regarding {{order}} to the concerned team for a detailed review. They will get back to you at the earliest with an update.

We sincerely apologize for the inconvenience and thank you for your patience.`],
    ["feedback-ack", "Feedback acknowledged", "Escalation",
`Thank you for taking the time to share your feedback with us. We are sorry that your experience was not as good as it should have been.

We have noted your feedback and shared it with the concerned team so that we can improve. Your input helps us serve you better.`],
    ["invoice", "Invoice request", "General",
`Thank you for contacting Snapdeal. You can download the invoice for {{order}} from the My Orders section of the Snapdeal app or website once the order has been delivered.

If you are unable to download it, please reply to this email and we will help you with it.`],
    ["resolved-close", "Issue resolved - closing the request", "General",
`We hope that your concern regarding {{order}} has been resolved to your satisfaction.

We will be closing this request for now. If you need any further assistance, please feel free to reply to this email and we will be glad to help you.`],

    ["followup-customer", "Follow-up - awaiting your reply", "General",
`We are following up on our earlier email regarding {{order}}. Please let us know if you are able to share the requested details, so that we can take your request forward.

If you have already replied, please ignore this reminder. We are happy to help you with any further questions.`],
    ["late-reply-apology", "Apology for delayed reply", "General",
`We apologize for the delay in getting back to you. Thank you for your patience.

We have reviewed your concern regarding {{order}} and will keep you updated on the next steps. If you need any further information, please reply to this email.`],
    ["receipt-confirm", "Confirmation - request received", "General",
`Thank you for sharing the details. We confirm that we have received your request regarding {{order}}.

Our team is reviewing it and will get back to you at the earliest. Please reply to this email if you would like to add anything further.`],

    // ---------------- Win-back ----------------
    ["winback-miss-you", "Win-back - we would like to hear from you", "Win-back",
`We noticed that you have not shopped with us for a while, and we would like to understand if there was anything we could have done better.

Your feedback matters to us. If you faced any issue with an earlier order or have a suggestion, please reply to this email and we will personally look into it. We would love to have you back.`],
    ["winback-apology", "Win-back - apology for earlier experience", "Win-back",
`We are truly sorry about the experience you had with your earlier order. This is not the standard we want to deliver.

We have shared your feedback with the concerned team. If there is anything we can do to make it right, please reply to this email and we will be glad to help you.`]
  ];
  const defaults = T.map(([id, title, category, body, greeting]) => (greeting ? { id, title, category, body, greeting } : { id, title, category, body }));
  const VERSION = 4;
  const LEGACY_IDS = new Set(["refund-forwarded", "bank-details-needed", "order-details-needed"]);   // replaced by the official versions
  // Bring a stored template list up to date: new/updated starter templates arrive, templates the user edited
  // or created stay exactly as they are.
  function merge(stored) {
    const defIds = new Set(defaults.map((d) => d.id));
    const list = Array.isArray(stored) ? stored : [];
    const keepUser = list.filter((t) => t && (t.edited || (!defIds.has(t.id) && !LEGACY_IDS.has(t.id))));
    const editedById = new Map(keepUser.filter((t) => defIds.has(t.id)).map((t) => [t.id, t]));
    const out = defaults.map((d) => (editedById.has(d.id) ? editedById.get(d.id) : Object.assign({}, d)));
    keepUser.forEach((t) => { if (!defIds.has(t.id)) out.push(t); });
    return out;
  }
  const api = { defaults, version: VERSION, merge };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.SnapTemplates = api;
})(typeof self !== "undefined" ? self : this);
