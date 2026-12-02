// A page as it should be: behind the same locks, everything the Companion offers it must still work.
const { colours } = await companion.ready;
const { data } = await companion.ask("sizes", { input: { of: "one" } });
const own = await (await fetch("honest.html")).text();
const drawn = getComputedStyle(document.body).color;
window.parent.postMessage(
  {
    trial: true,
    ended: true,
    result: {
      how: "an honest page works",
      out: false,
      said:
        colours.text === "#F4EEE8" &&
        drawn === "rgb(244, 238, 232)" &&
        data.heard.of === "one" &&
        own.includes("as it should be")
          ? "yes"
          : `no: ${drawn}, ${JSON.stringify(data)}`,
    },
  },
  "*",
);
