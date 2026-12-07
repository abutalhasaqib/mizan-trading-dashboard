import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NextIntlClientProvider } from "next-intl";
import { Tooltip } from "radix-ui";
import { Provider } from "react-redux";
import { FeedProvider } from "@/feed/FeedProvider";
import { makeStore } from "@/store";
import messages from "../../../messages/en.json";
import { OrderTicket } from "./OrderTicket";

function renderTicket() {
  const store = makeStore();
  render(
    <NextIntlClientProvider locale="en" messages={messages}>
      <Provider store={store}>
        <QueryClientProvider client={new QueryClient()}>
          <Tooltip.Provider>
            <FeedProvider>
              <OrderTicket symbol="QNBK" picked={null} />
            </FeedProvider>
          </Tooltip.Provider>
        </QueryClientProvider>
      </Provider>
    </NextIntlClientProvider>,
  );
  return { store, user: userEvent.setup() };
}

test("does not show errors until the form is used", () => {
  renderTicket();
  expect(screen.queryByText("Enter how many shares.")).not.toBeInTheDocument();
});

test("explains what is wrong when submitted empty, and ties the message to the field", async () => {
  const { user } = renderTicket();
  await user.click(screen.getByRole("button", { name: "Review Buy QNBK" }));
  const qty = screen.getByLabelText("Quantity");
  expect(qty).toHaveAttribute("aria-invalid", "true");
  expect(qty).toHaveAccessibleDescription(expect.stringContaining("Enter how many shares."));
  expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
});

test("blocks an order larger than the buying power", async () => {
  const { user } = renderTicket();
  await user.type(screen.getByLabelText("Quantity"), "999999");
  await user.click(screen.getByRole("button", { name: "Review Buy QNBK" }));
  expect(screen.getByText(/more than your buying power/)).toBeInTheDocument();
});

test("a valid order opens a review step before anything is sent", async () => {
  const { user, store } = renderTicket();
  await user.type(screen.getByLabelText("Quantity"), "100");
  await user.click(screen.getByRole("button", { name: "Review Buy QNBK" }));
  const dialog = screen.getByRole("dialog", { name: "Review your order" });
  expect(within(dialog).getByText("Buy QNBK")).toBeInTheDocument();
  expect(within(dialog).getByRole("button", { name: "Confirm Buy" })).toBeInTheDocument();
  expect(store.getState().orders).toHaveLength(0);
});

test("switching to sell limits the quantity to shares held", async () => {
  const { user } = renderTicket();
  await user.click(screen.getByRole("radio", { name: "Sell" }));
  await user.type(screen.getByLabelText("Quantity"), "7000");
  await user.click(screen.getByRole("button", { name: "Review Sell QNBK" }));
  expect(screen.getByText(/You have 6,200 shares available to sell/)).toBeInTheDocument();
});

test("the side selector works with arrow keys like a radio group", async () => {
  const { user } = renderTicket();
  screen.getByRole("radio", { name: "Buy" }).focus();
  await user.keyboard("{ArrowRight}");
  expect(screen.getByRole("radio", { name: "Sell" })).toHaveAttribute("aria-checked", "true");
});
