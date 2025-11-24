

'use server';

import { aiStylistRecommendation, type AIStylistRecommendationInput } from '@/ai/flows/ai-stylist';
import { submitReview as submitReviewService, type ReviewSubmission } from '@/services/review-service';
import { 
    updateProfile, 
    changePassword, 
    deleteAccount as deleteAccountService,
    getAddresses,
    addAddress,
    updateAddress,
    deleteAddress,
    setDefaultAddress,
    type Address,
    getPaymentMethods,
    addPaymentMethod,
    deletePaymentMethod,
    setDefaultPaymentMethod,
    getDefaultPaymentMethod,
    type PaymentMethod,
    getCart,
    addToCart,
    removeFromCart,
    updateCartItemQuantity,
    getWishlist,
    addToWishlist,
    removeFromWishlist,
    getAllUsers as getAllUsersService,
    updateUserRole as updateUserRoleService,
    getDeliveryStaff as getDeliveryStaffService,
    type User,
} from '@/services/user-service';
import { 
    getOrdersForUser, 
    placeOrder, 
    requestReturn,
    getReturnRequests,
    approveReturn,
    denyReturn,
    getAllOrders,
    updateOrderStatus,
    getManagerOrderById,
    assignDeliveryStaff as assignDeliveryStaffService,
    getOrdersForDeliveryStaff as getOrdersForDeliveryStaffService,
    type Order,
    type OrderStatus,
} from '@/services/order-service';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { addProduct, updateProduct, deleteProduct, type Product } from '@/services/product-service';
import { getAnalytics, generateReport as generateReportService, ReportData } from '@/services/analytics-service';
import { askQuestion, answerQuestion, setQuestionVisibility, getAllQuestions } from '@/services/qanda-service';
import { 
    createDiscount, 
    updateDiscount, 
    deleteDiscount, 
    validateDiscountCode,
    type Discount
} from '@/services/discount-service';
import { 
    createCategory, 
    addSubcategory,
    updateCategory,
    deleteCategory,
    updateSubcategory,
    deleteSubcategory
} from '@/services/category-service';
import {
    createPromotion,
    updatePromotion,
    deletePromotion,
    type Promotion,
} from '@/services/promotion-service';
import { 
    getSettings,
    updateSettings,
    type Settings,
} from '@/services/settings-service';
import { 
    createBlogPost, 
    updateBlogPost, 
    deleteBlogPost, 
    BlogPost 
} from '@/services/blog-service';


export async function getAIStylistRecommendation(input: AIStylistRecommendationInput) {
  try {
    const result = await aiStylistRecommendation(input);
    return { success: true, data: result };
  } catch (error) {
    console.error(error);
    return { success: false, error: 'An error occurred while getting your recommendation. Please try again.' };
  }
}

export async function submitReview(reviewData: ReviewSubmission) {
  const result = await submitReviewService(reviewData);
  if (result.success) {
    revalidatePath(`/products/${reviewData.productId}`);
  }
  return result;
}

const profileSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters.'),
  email: z.string().email('Please enter a valid email.'),
});

export async function updateProfileAction(formData: z.infer<typeof profileSchema>) {
   const result = await updateProfile(formData);
    if (result.success) {
        revalidatePath('/profile');
        revalidatePath('/'); // To update header
    }
    return result;
}

const passwordSchema = z.object({
    currentPassword: z.string().min(1, 'Please enter your current password.'),
    newPassword: z.string().min(6, 'New password must be at least 6 characters.'),
    confirmNewPassword: z.string().min(6, 'New password must be at least 6 characters.'),
  }).refine((data) => data.newPassword === data.confirmNewPassword, {
    message: "New passwords don't match",
    path: ['confirmNewPassword'],
  });


export async function changePasswordAction(formData: z.infer<typeof passwordSchema>) {
    const { confirmNewPassword, ...passwordData } = formData;
    return await changePassword(passwordData);
}


export async function deleteAccountAction() {
    return await deleteAccountService();
}

export async function getAddressesAction() {
    return await getAddresses();
}

export async function addAddressAction(address: Address) {
    const result = await addAddress(address);
    if(result.success) {
        revalidatePath('/profile');
        revalidatePath('/checkout');
    }
    return result;
}

export async function updateAddressAction(address: Address) {
    const result = await updateAddress(address);
     if(result.success) {
        revalidatePath('/profile');
        revalidatePath('/checkout');
    }
    return result;
}

export async function deleteAddressAction(addressId: string) {
    const result = await deleteAddress(addressId);
    if(result.success) {
        revalidatePath('/profile');
        revalidatePath('/checkout');
    }
    return result;
}

export async function setDefaultAddressAction(addressId: string) {
    const result = await setDefaultAddress(addressId);
    if(result.success) {
        revalidatePath('/profile');
        revalidatePath('/checkout');
    }
    return result;
}

export async function getOrdersAction() {
    return await getOrdersForUser();
}

// Payment Method Actions
export async function getPaymentMethodsAction() {
    return await getPaymentMethods();
}

export async function addPaymentMethodAction(method: { cardholderName: string, cardNumber: string, expiryDate: string, isDefault?: boolean }) {
    const result = await addPaymentMethod(method);
    if(result.success) {
        revalidatePath('/profile');
        revalidatePath('/checkout');
    }
    return result;
}

export async function deletePaymentMethodAction(methodId: string) {
    const result = await deletePaymentMethod(methodId);
    if(result.success) {
        revalidatePath('/profile');
        revalidatePath('/checkout');
    }
    return result;
}

export async function setDefaultPaymentMethodAction(methodId: string) {
    const result = await setDefaultPaymentMethod(methodId);
    if(result.success) {
        revalidatePath('/profile');
        revalidatePath('/checkout');
    }
    return result;
}

export async function getDefaultPaymentMethodAction() {
    return await getDefaultPaymentMethod();
}

// Cart Actions
export async function getCartAction() {
    return await getCart();
}

export async function addToCartAction(productId: string) {
  const result = await addToCart(productId);
  if (result.success) {
    revalidatePath('/');
    revalidatePath('/cart-sheet'); // A way to hint revalidation
  }
  return result;
}

export async function removeFromCartAction(productId: string) {
  const result = await removeFromCart(productId);
  if (result.success) {
    revalidatePath('/');
    revalidatePath('/cart-sheet');
  }
  return result;
}

export async function updateCartItemQuantityAction(productId: string, quantity: number) {
  const result = await updateCartItemQuantity(productId, quantity);
   if (result.success) {
    revalidatePath('/');
    revalidatePath('/cart-sheet');
  }
  return result;
}


// Wishlist Actions
export async function getWishlistAction() {
    return getWishlist();
}

export async function addToWishlistAction(productId: string) {
    const result = await addToWishlist(productId);
     if (result.success) {
        revalidatePath('/');
    }
    return result;
}

export async function removeFromWishlistAction(productId: string) {
    const result = await removeFromWishlist(productId);
    if (result.success) {
        revalidatePath('/');
    }
    return result;
}

// Checkout Action
export async function placeOrderAction(data: { shippingAddressId: string, paymentMethodId: string, discountCode?: string }) {
    const result = await placeOrder(data);
    if(result.success) {
        revalidatePath('/');
        revalidatePath('/profile');
        revalidatePath('/admin/dashboard');
    }
    return result;
}

export async function requestReturnAction(orderId: string, reason: string) {
    const result = await requestReturn(orderId, reason);
    if (result.success) {
        revalidatePath('/profile');
    }
    return result;
}


// Admin / Manager Actions
export async function getAllOrdersAction(): Promise<Order[]> {
    return await getAllOrders();
}

export async function updateOrderStatusAction(orderId: string, status: OrderStatus) {
    const result = await updateOrderStatus(orderId, status);
    if (result.success) {
        revalidatePath('/admin/dashboard');
        revalidatePath('/admin/orders');
        revalidatePath(`/admin/orders/${orderId}`);
        revalidatePath('/delivery/dashboard');
    }
    return result;
}


export async function getReturnRequestsAction(): Promise<Order[]> {
    return await getReturnRequests();
}

export async function approveReturnAction(orderId: string) {
    const result = await approveReturn(orderId);
    if (result.success) {
        revalidatePath('/admin/dashboard');
        revalidatePath('/admin/returns');
    }
    return result;
}

export async function denyReturnAction(orderId: string) {
    const result = await denyReturn(orderId);
    if (result.success) {
        revalidatePath('/admin/dashboard');
        revalidatePath('/admin/returns');
    }
    return result;
}

// Product Management Actions
export async function addProductAction(productData: Omit<Product, '_id' | 'averageRating' | 'reviewCount' | 'hint'>) {
    const result = await addProduct(productData);
    if (result.success) {
        revalidatePath('/admin/dashboard');
        revalidatePath('/admin/products');
        revalidatePath('/products');
        revalidatePath('/');
    }
    return result;
}

export async function updateProductAction(productData: Product) {
    const result = await updateProduct(productData);
    if (result.success) {
        revalidatePath('/admin/dashboard');
        revalidatePath(`/products/${productData._id}`);
        revalidatePath('/products');
        revalidatePath('/admin/products');
        revalidatePath('/');
    }
    return result;
}

export async function deleteProductAction(productId: string) {
    const result = await deleteProduct(productId);
    if (result.success) {
        revalidatePath('/admin/dashboard');
        revalidatePath('/admin/products');
        revalidatePath('/products');
        revalidatePath('/');
    }
    return result;
}


// Analytics Action
export async function getAnalyticsAction() {
    return getAnalytics();
}

// Q&A Actions
export async function askQuestionAction(productId: string, question: string) {
    const result = await askQuestion(productId, question);
    if (result.success) {
        revalidatePath(`/products/${productId}`);
    }
    return result;
}

export async function getAllQuestionsAction() {
    return await getAllQuestions();
}

export async function answerQuestionAction(questionId: string, answer: string) {
    const result = await answerQuestion(questionId, answer);
    if (result.success) {
        revalidatePath('/admin/qanda');
    }
    return result;
}

export async function setQuestionVisibilityAction(questionId: string, isPublic: boolean) {
    const result = await setQuestionVisibility(questionId, isPublic);
    if (result.success) {
        revalidatePath('/admin/qanda');
    }
    return result;
}

// Discount Actions
export async function createDiscountAction(data: Omit<Discount, '_id' | 'createdAt'>) {
    const result = await createDiscount(data);
    if (result.success) {
        revalidatePath('/admin/discounts');
    }
    return result;
}

export async function updateDiscountAction(data: Discount) {
    const result = await updateDiscount(data);
    if (result.success) {
        revalidatePath('/admin/discounts');
    }
    return result;
}

export async function deleteDiscountAction(discountId: string) {
    const result = await deleteDiscount(discountId);
    if (result.success) {
        revalidatePath('/admin/discounts');
    }
    return result;
}

export async function validateDiscountCodeAction(code: string) {
    return validateDiscountCode(code);
}

// New action for manager to get a single order
export async function getManagerOrderByIdAction(orderId: string): Promise<{ success: boolean; data?: Order; error?: string }> {
    return getManagerOrderById(orderId);
}

// Category Actions
export async function createCategoryAction(name: string) {
    const result = await createCategory(name);
    if (result.success) {
        revalidatePath('/admin/products');
    }
    return result;
}

export async function addSubcategoryAction(categoryId: string, name: string) {
    const result = await addSubcategory(categoryId, name);
    if (result.success) {
        revalidatePath('/admin/products');
    }
    return result;
}

export async function updateCategoryAction(categoryId: string, newName: string) {
    const result = await updateCategory(categoryId, newName);
    if (result.success) {
        revalidatePath('/admin/products');
        revalidatePath('/products');
    }
    return result;
}

export async function deleteCategoryAction(categoryId: string) {
    const result = await deleteCategory(categoryId);
    if (result.success) {
        revalidatePath('/admin/products');
    }
    return result;
}

export async function updateSubcategoryAction(categoryId: string, oldName: string, newName: string) {
    const result = await updateSubcategory(categoryId, oldName, newName);
    if (result.success) {
        revalidatePath('/admin/products');
        revalidatePath('/products');
    }
    return result;
}

export async function deleteSubcategoryAction(categoryId: string, subcategoryName: string) {
    const result = await deleteSubcategory(categoryId, subcategoryName);
    if (result.success) {
        revalidatePath('/admin/products');
    }
    return result;
}

// Promotion Actions
export async function createPromotionAction(data: Omit<Promotion, '_id' | 'createdAt'>) {
    const result = await createPromotion(data);
    if (result.success) {
        revalidatePath('/admin/promotions');
        revalidatePath('/');
    }
    return result;
}

export async function updatePromotionAction(data: Promotion) {
    const result = await updatePromotion(data);
    if (result.success) {
        revalidatePath('/admin/promotions');
        revalidatePath('/');
    }
    return result;
}

export async function deletePromotionAction(promotionId: string) {
    const result = await deletePromotion(promotionId);
    if (result.success) {
        revalidatePath('/admin/promotions');
        revalidatePath('/');
    }
    return result;
}

// User Management Actions (Admin only)
export async function getAllUsersAction() {
    return await getAllUsersService();
}

export async function updateUserRoleAction(userId: string, role: 'customer' | 'manager' | 'admin' | 'delivery_staff') {
    const result = await updateUserRoleService(userId, role);
    if (result.success) {
        revalidatePath('/admin/users');
    }
    return result;
}

// Settings Actions (Admin only)
export async function getSettingsAction() {
    return await getSettings();
}

export async function updateSettingsAction(settings: Settings) {
    const result = await updateSettings(settings);
    if (result.success) {
        revalidatePath('/admin/settings');
        revalidatePath('/checkout');
    }
    return result;
}

// Report Actions (Admin only)
export async function generateReportAction(dateRange: { from: Date; to: Date }): Promise<ReportData | null> {
    return await generateReportService(dateRange.from, dateRange.to);
}

// Delivery Actions
export async function getDeliveryStaffAction() {
    return await getDeliveryStaffService();
}

export async function assignDeliveryStaffAction(orderId: string, staffId: string) {
    const result = await assignDeliveryStaffService(orderId, staffId);
    if (result.success) {
        revalidatePath(`/admin/orders/${orderId}`);
    }
    return result;
}

export async function getOrdersForDeliveryStaffAction() {
    return await getOrdersForDeliveryStaffService();
}

// Blog Post Actions (Admin only)
export async function createBlogPostAction(data: Omit<BlogPost, '_id' | 'createdAt' | 'updatedAt' | 'slug' | 'authorId' | 'authorName'>) {
    const result = await createBlogPost(data);
    if (result.success) {
        revalidatePath('/admin/blog');
        revalidatePath('/blog');
        revalidatePath('/');
    }
    return result;
}

export async function updateBlogPostAction(postId: string, data: Omit<BlogPost, '_id' | 'createdAt' | 'updatedAt' | 'slug' | 'authorId' | 'authorName'>) {
    const result = await updateBlogPost(postId, data);
    if (result.success) {
        revalidatePath('/admin/blog');
        revalidatePath('/blog');
        revalidatePath(`/blog/${result.slug}`);
        revalidatePath('/');
    }
    return result;
}

export async function deleteBlogPostAction(postId: string) {
    const result = await deleteBlogPost(postId);
    if (result.success) {
        revalidatePath('/admin/blog');
        revalidatePath('/blog');
        revalidatePath('/');
    }
    return result;
}
