const ROWS: { raw: string; out: string }[] = [
  { raw: "21:00 현관문이 밖에서 열림", out: "막 들어옴" },
  { raw: "22:00 욕실 습도 85%", out: "샤워 직후" },
  { raw: "22:50 침대에 사람이 누움", out: "곧 잠듦" },
];

export function Privacy() {
  return (
    <section className="mood wall" data-light="late" aria-labelledby="wall-title">
      <div className="sec-head">
        <h2 id="wall-title">집 안의 기록은 집 안에 둡니다</h2>
        <p>밖으로는 ‘막 들어옴’ 같은 결과만 보내도록 설계했습니다. <br />실제 기기에서는 아직 돌려 보지 못했습니다.</p>
      </div>
      <table>
        <thead>
          <tr>
            <th scope="col">집 안에 남는 것</th>
            <th scope="col">밖으로 나가는 것</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.map((r) => (
            <tr key={r.out}>
              <td>{r.raw}</td>
              <td>{r.out}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
