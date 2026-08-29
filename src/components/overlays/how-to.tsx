import { Button } from "@/components/ui/button";
import { useGame } from "@/game/store";

export function HowTo() {
  return (
    <div className="absolute inset-0 z-30 overflow-y-auto bg-bg px-4 py-8">
      <div className="mx-auto w-full max-w-md">
        <h2 className="font-display text-3xl text-fg">Jak grać</h2>
        <dl className="mt-5 space-y-4 text-sm">
          <div>
            <dt className="font-medium text-fg">Ruch</dt>
            <dd className="mt-1 text-fg-muted">A / D albo strzałki. Na telefonie — przyciski na dole. Spacja lub W — skok.</dd>
          </div>
          <div>
            <dt className="font-medium text-fg">Kopanie i budowa</dt>
            <dd className="mt-1 text-fg-muted">
              Wybierz kilof na pasku i trzymaj użycie (klik albo przycisk kilofa). Bloki stawiasz tym samym przyciskiem,
              gdy wybrany jest materiał. Zasięg to kilka kratek przed tobą; na komputerze celujesz myszą.
            </dd>
          </div>
          <div>
            <dt className="font-medium text-fg">Walka</dt>
            <dd className="mt-1 text-fg-muted">
              Miecz w wybranym slocie i użycie. W dzień skaczą szlamy, w nocy wychodzą nocniki. Nocniki palą się o świcie.
            </dd>
          </div>
          <div>
            <dt className="font-medium text-fg">Rzemiosło</dt>
            <dd className="mt-1 text-fg-muted">
              Zbierz drewno na stół, kamień na piec, rudę na sztabki. Lepszy kilof otwiera twardszy kamień. Z żelu,
              soczewek i złota składasz Oko Fazy — wezwanie bossa.
            </dd>
          </div>
          <div>
            <dt className="font-medium text-fg">Cel</dt>
            <dd className="mt-1 text-fg-muted">Przetrwaj noc, zejdź do piekła, pokonaj Oko Fazy. Świat zapisuje się sam.</dd>
          </div>
        </dl>
        <Button className="mt-8 w-full" onClick={() => useGame.getState().setPhase("title")}>
          Wróć
        </Button>
      </div>
    </div>
  );
}
