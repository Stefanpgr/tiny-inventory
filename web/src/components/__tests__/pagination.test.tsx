import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { Pagination } from "../pagination";

describe("Pagination", () => {
  it("renders nothing when there is only one page", () => {
    const { container } = render(
      <Pagination page={1} totalPages={1} total={5} onPageChange={() => {}} />,
    );
    expect(container.innerHTML).toBe("");
  });

  it("renders page info and navigation buttons", () => {
    render(
      <Pagination page={2} totalPages={5} total={100} onPageChange={() => {}} />,
    );
    expect(screen.getByText("Page 2 of 5 (100 total products)")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /previous/i })).toBeEnabled();
    expect(screen.getByRole("button", { name: /next/i })).toBeEnabled();
  });

  it("disables Previous on first page", () => {
    render(
      <Pagination page={1} totalPages={3} total={60} onPageChange={() => {}} />,
    );
    expect(screen.getByRole("button", { name: /previous/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: /next/i })).toBeEnabled();
  });

  it("disables Next on last page", () => {
    render(
      <Pagination page={3} totalPages={3} total={60} onPageChange={() => {}} />,
    );
    expect(screen.getByRole("button", { name: /previous/i })).toBeEnabled();
    expect(screen.getByRole("button", { name: /next/i })).toBeDisabled();
  });
});
