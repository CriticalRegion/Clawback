import { BigButton, H1, Page, Sub } from "@/components/ui";

export default function NotFound() {
  return (
    <Page>
      <H1>Page not found</H1>
      <Sub>That link doesn't lead anywhere in Clawback.</Sub>
      <BigButton to="/" label="Go home" />
    </Page>
  );
}
