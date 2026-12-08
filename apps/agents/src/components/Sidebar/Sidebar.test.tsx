import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { MemoryRouter } from "react-router-dom";
import Sidebar from "./Sidebar";

const renderSidebar = (initialEntry: string) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[initialEntry]}>
        <Sidebar />
      </MemoryRouter>
    </QueryClientProvider>,
  );
};

const getActiveLinks = () =>
  screen
    .getAllByRole("link")
    .filter((link) => link.classList.contains("active"));

describe("Agents Sidebar", () => {
  it.each([
    ["/", "Investigations"],
    ["/?tab=investigations", "Investigations"],
    ["/?tab=triggers", "Trigger Rules"],
    ["/?tab=policies", "Policies & BYO-LLM"],
    ["/?tab=gateway", "MCP Gateway"],
    ["/?tab=guide", "Product Info & Guide"],
    ["/info", "Product Info & Guide"],
    ["/investigations", "Investigations"],
    ["/triggers", "Trigger Rules"],
    ["/policies", "Policies & BYO-LLM"],
    ["/mcp", "MCP Gateway"],
  ])(
    "highlights only %s -> %s",
    (initialEntry, expectedLabel) => {
      renderSidebar(initialEntry);

      const activeLinks = getActiveLinks();
      expect(activeLinks).toHaveLength(1);
      expect(activeLinks[0]).toHaveTextContent(expectedLabel);
      expect(activeLinks[0]).toHaveAttribute("aria-current", "page");
    },
  );

  it("moves highlight to a single item when clicking across tab links", () => {
    renderSidebar("/");

    expect(getActiveLinks()).toHaveLength(1);
    expect(getActiveLinks()[0]).toHaveTextContent("Investigations");

    fireEvent.click(screen.getByRole("link", { name: "Trigger Rules" }));
    expect(getActiveLinks()).toHaveLength(1);
    expect(getActiveLinks()[0]).toHaveTextContent("Trigger Rules");

    fireEvent.click(screen.getByRole("link", { name: "Policies & BYO-LLM" }));
    expect(getActiveLinks()).toHaveLength(1);
    expect(getActiveLinks()[0]).toHaveTextContent("Policies & BYO-LLM");

    fireEvent.click(screen.getByRole("link", { name: "MCP Gateway" }));
    expect(getActiveLinks()).toHaveLength(1);
    expect(getActiveLinks()[0]).toHaveTextContent("MCP Gateway");

    fireEvent.click(screen.getByRole("link", { name: "Product Info & Guide" }));
    expect(getActiveLinks()).toHaveLength(1);
    expect(getActiveLinks()[0]).toHaveTextContent("Product Info & Guide");

    fireEvent.click(screen.getByRole("link", { name: "Investigations" }));
    expect(getActiveLinks()).toHaveLength(1);
    expect(getActiveLinks()[0]).toHaveTextContent("Investigations");
  });
});
