import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

/**
 * Bug Condition Exploration Test - Hero Images Cache Invalidation
 * 
 * **Property 1: Bug Condition** - Cache Invalidation After Hero Image Mutations
 * **Validates: Requirements 2.1, 2.2, 2.3**
 * 
 * This test verifies that hero image mutations (POST, PATCH, DELETE) trigger
 * `revalidateTag("heroImages")` calls to ensure the homepage reflects changes
 * immediately.
 * 
 * **CRITICAL**: This test MUST FAIL on unfixed code - failure confirms the bug exists.
 * The test encodes expected behavior and will pass after the fix is implemented.
 */

// Mock Next.js cache module
const mockRevalidateTag = vi.fn();

vi.mock("next/cache", () => ({
  revalidateTag: mockRevalidateTag,
}));

// Mock the auth module
vi.mock("@/lib/auth", () => ({
  getSession: vi.fn().mockResolvedValue({
    userId: "admin-1",
    email: "admin@test.com",
    name: "Test Admin",
    role: "admin",
  }),
  hasAdminAccess: vi.fn((session) =>
    Boolean(session && (session.role === "admin" || session.role === "superadmin"))
  ),
}));

// Mock the mongodb connection
vi.mock("@/lib/mongodb", () => ({
  default: vi.fn().mockResolvedValue(undefined),
}));

// Mock the imgbb utility
vi.mock("@/lib/imgbb", () => ({
  deleteFromImgbb: vi.fn().mockResolvedValue(undefined),
}));

// Create mock HeroImage model
const mockHeroImageCreate = vi.fn();
const mockHeroImageFindById = vi.fn();
const mockHeroImageFindByIdAndUpdate = vi.fn();
const mockHeroImageFind = vi.fn();
const mockHeroImageDeleteOne = vi.fn();

vi.mock("@/models/HeroImage", () => ({
  default: {
    create: mockHeroImageCreate,
    findById: mockHeroImageFindById,
    findByIdAndUpdate: mockHeroImageFindByIdAndUpdate,
    find: mockHeroImageFind,
  },
}));

describe("Hero Images API - Cache Invalidation Bug Condition Test", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // Reset the mock to track calls
    mockRevalidateTag.mockClear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("POST /api/admin/hero-images - Cache Invalidation", () => {
    it("should call revalidateTag('heroImages') after successfully creating a hero image", async () => {
      // Arrange: Set up mock to simulate successful creation
      const mockHeroImage = {
        _id: "test-id-1",
        title: "Test Hero Image",
        imageUrl: "https://i.ibb.co/test.jpg",
        order: 1,
        isActive: true,
      };
      mockHeroImageCreate.mockResolvedValue(mockHeroImage);

      // Import the route handler after mocks are set up
      const { POST } = await import("./route");

      // Act: Execute the POST handler
      const request = new Request("http://localhost/api/admin/hero-images", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mockHeroImage),
      });

      const response = await POST(request as any);
      const result = await response.json();

      // Assert: Verify the mutation succeeded
      expect(response.status).toBe(201);
      expect(result.image).toBeDefined();

      // BUG CONDITION CHECK: revalidateTag should have been called
      // EXPECTED: mockRevalidateTag to have been called with "heroImages"
      // ON UNFIXED CODE: This assertion will FAIL because revalidateTag is never called
      expect(mockRevalidateTag).toHaveBeenCalledWith("heroImages");
      expect(mockRevalidateTag).toHaveBeenCalledTimes(1);
    });

    it("should NOT call revalidateTag when POST operation fails", async () => {
      // Arrange: Set up mock to simulate failure
      mockHeroImageCreate.mockRejectedValue(new Error("Database error"));

      const { POST } = await import("./route");

      // Act: Execute the POST handler
      const request = new Request("http://localhost/api/admin/hero-images", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Test" }),
      });

      const response = await POST(request as any);

      // Assert: Error response, no cache invalidation
      expect(response.status).toBe(500);
      expect(mockRevalidateTag).not.toHaveBeenCalled();
    });
  });

  describe("PATCH /api/admin/hero-images/[id] - Cache Invalidation", () => {
    it("should call revalidateTag('heroImages') after successfully updating a hero image", async () => {
      // Arrange: Set up mock to simulate successful update
      const mockUpdatedImage = {
        _id: "test-id-2",
        title: "Updated Hero Image",
        imageUrl: "https://i.ibb.co/updated.jpg",
        order: 2,
        isActive: true,
      };
      mockHeroImageFindByIdAndUpdate.mockResolvedValue(mockUpdatedImage);

      // Import the route handler after mocks are set up
      const { PATCH } = await import("./[id]/route");

      // Act: Execute the PATCH handler
      const request = new Request("http://localhost/api/admin/hero-images/test-id-2", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order: 2 }),
      });

      const response = await PATCH(request as any, { params: Promise.resolve({ id: "test-id-2" }) });
      const result = await response.json();

      // Assert: Verify the mutation succeeded
      expect(response.status).toBe(200);
      expect(result.image).toBeDefined();

      // BUG CONDITION CHECK: revalidateTag should have been called
      // EXPECTED: mockRevalidateTag to have been called with "heroImages"
      // ON UNFIXED CODE: This assertion will FAIL because revalidateTag is never called
      expect(mockRevalidateTag).toHaveBeenCalledWith("heroImages");
      expect(mockRevalidateTag).toHaveBeenCalledTimes(1);
    });

    it("should NOT call revalidateTag when PATCH operation fails", async () => {
      // Arrange: Set up mock to simulate failure
      mockHeroImageFindByIdAndUpdate.mockResolvedValue(null);

      const { PATCH } = await import("./[id]/route");

      // Act: Execute the PATCH handler
      const request = new Request("http://localhost/api/admin/hero-images/nonexistent", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order: 5 }),
      });

      const response = await PATCH(request as any, { params: Promise.resolve({ id: "nonexistent" }) });

      // Assert: Not found response, no cache invalidation
      expect(response.status).toBe(404);
      expect(mockRevalidateTag).not.toHaveBeenCalled();
    });
  });

  describe("DELETE /api/admin/hero-images/[id] - Cache Invalidation", () => {
    it("should call revalidateTag('heroImages') after successfully deleting a hero image", async () => {
      // Arrange: Set up mock to simulate successful deletion
      const mockImageToDelete = {
        _id: "test-id-3",
        title: "Image to Delete",
        imageUrl: "https://i.ibb.co/delete.jpg",
        imageDeleteUrl: "https://ibb.co/delete/abc123",
        deleteOne: vi.fn().mockResolvedValue(undefined),
      };
      mockHeroImageFindById.mockResolvedValue(mockImageToDelete);

      // Import the route handler after mocks are set up
      const { DELETE } = await import("./[id]/route");

      // Act: Execute the DELETE handler
      const request = new Request("http://localhost/api/admin/hero-images/test-id-3", {
        method: "DELETE",
      });

      const response = await DELETE(request as any, { params: Promise.resolve({ id: "test-id-3" }) });
      const result = await response.json();

      // Assert: Verify the mutation succeeded
      expect(response.status).toBe(200);
      expect(result.success).toBe(true);

      // BUG CONDITION CHECK: revalidateTag should have been called
      // EXPECTED: mockRevalidateTag to have been called with "heroImages"
      // ON UNFIXED CODE: This assertion will FAIL because revalidateTag is never called
      expect(mockRevalidateTag).toHaveBeenCalledWith("heroImages");
      expect(mockRevalidateTag).toHaveBeenCalledTimes(1);
    });

    it("should NOT call revalidateTag when DELETE operation fails", async () => {
      // Arrange: Set up mock to simulate failure
      mockHeroImageFindById.mockResolvedValue(null);

      const { DELETE } = await import("./[id]/route");

      // Act: Execute the DELETE handler
      const request = new Request("http://localhost/api/admin/hero-images/nonexistent", {
        method: "DELETE",
      });

      const response = await DELETE(request as any, { params: Promise.resolve({ id: "nonexistent" }) });

      // Assert: Success response (idempotent delete), no cache invalidation needed
      // Note: The current implementation returns success even for non-existent images
      expect(response.status).toBe(200);
      // No revalidateTag should be called since nothing was actually deleted
      expect(mockRevalidateTag).not.toHaveBeenCalled();
    });
  });

  describe("GET operations - No Cache Invalidation Required", () => {
    it("should NOT call revalidateTag on GET requests", async () => {
      // Arrange: Set up mock for GET
      mockHeroImageFind.mockReturnValue({
        sort: vi.fn().mockReturnThis(),
        lean: vi.fn().mockResolvedValue([]),
      });

      const { GET } = await import("./route");

      // Act: Execute the GET handler
      const response = await GET();

      // Assert: GET should not trigger cache invalidation
      expect(response.status).toBe(200);
      expect(mockRevalidateTag).not.toHaveBeenCalled();
    });
  });
});
