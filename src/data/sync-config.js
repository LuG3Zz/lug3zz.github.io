// 远程同步配置。
// 首次在弹窗里完成 sync-setup 后，把弹窗显示的 gist ID 填到下面，
// 重新构建部署后，任何设备都只需输入密码即可登录。
// 该 gist 只存 AES-GCM 密文，ID 本身是公开信息，无泄露风险。
export default {
  provider: "github", // "github" | "gitee"
  gistId: "2b2c541fc930c03c9ea76040dbcf96f5",
};
