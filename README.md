# usage-bar

Claude Code에서 Claude 사용량을 화면에 늘 띄워 두는 mod입니다.

- 현재 세션(5시간) 사용률 %와 리셋까지 남은 시간
- 주간 한도 사용률 %와 리셋까지 남은 시간

## 표시 위치

- 입력창 위 띠: 세션·주간 막대 (70% 이상 노랑, 90% 이상 빨강)
- 상태 표시줄: `세션 42% (2시간 15분 후 리셋) · 주간 7% (2일 3시간 후 리셋)`
- 앱에서는 채팅 옆 작은 패널 "Claude 사용량"

## 갱신 방식

자동 반복 새로고침은 하지 않습니다. 다음 때에만 갱신됩니다.

- 대화 턴이 끝날 때
- `/usage-bar` 입력 시 (패널을 다시 여는 데도 씀)
- 세션 시작 시 한 번

값은 Claude Code가 마지막 응답에서 이미 받은 한도 정보를 읽으므로 추가 API 요청이 없습니다.
구독(Pro/Max) 계정에서만 값이 표시되며, 새 세션은 첫 응답 뒤부터 표시됩니다.

## 설치

Claude Code 터미널 세션의 프롬프트에서:

```
/plugin install usage-bar --marketplace ohdonghyun35-code/claude-usage-bar
```

셸에서:

```bash
claude plugin install usage-bar --marketplace ohdonghyun35-code/claude-usage-bar
```

`Add marketplace?`에는 `y`, 범위는 user를 고르면 이후 모든 세션에서 켜집니다.
데스크톱 앱에서는 프롬프트 옆 + → Plugins → Add marketplace에 `ohdonghyun35-code/claude-usage-bar`를 넣고 Add plugin.

## 라이선스

MIT
