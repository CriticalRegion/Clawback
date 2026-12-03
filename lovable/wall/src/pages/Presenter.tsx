import { BigButton, H1, Page, Sub } from "@/components/ui";

export default function Presenter() {
  return (
    <Page>
      <H1>Presenter</H1>
      <Sub>Admin actions (reset room, post a win) run from our scripts, not this app.</Sub>
      <BigButton to="/wall/demo" label="Open /wall/demo" />
      <BigButton to="/wall/rehearsal" label="Open /wall/rehearsal" />
      <BigButton to="/join?room=demo" label="Open /join?room=demo" />
      <BigButton to="/join?room=rehearsal" label="Open /join?room=rehearsal" />
      <BigButton to="/more" label="Open /more" />
    </Page>
  );
}
