const ROWS: { raw: string[]; out: string }[] = [
  { raw: ["현관문이 21:00에 밖에서 열림"], out: "막 들어옴" },
  { raw: ["인덕션이 켜져 있다가 19:20에 꺼짐"], out: "요리 끝" },
  { raw: ["욕실 습도가 10분 사이 48%에서 85%로 오름"], out: "샤워 직후" },
  { raw: ["침대에 사람이 누움", "잠드는 시각까지 10분"], out: "곧 잠듦" },
];

export function Privacy() {
  return (
    <section className="mood wall" data-light="late" aria-labelledby="wall-title">
      <div className="sec-head">
        <h2 id="wall-title">집 안의 기록은 집 안에 둡니다</h2>
        <p>문을 연 시각, 침대에 누운 때, 방마다 움직인 기록은 집 안의 기기에서만 쓰고, 밖으로는 ‘요리 끝’ 같은 결과만 보내도록 설계했습니다. 아직 실제 기기에서 돌려 보지는 못해서 지금은 서버가 그 일을 대신합니다.</p>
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
              <td>
                {r.raw.map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </td>
              <td>{r.out}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
