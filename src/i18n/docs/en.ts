// The Docs page, in English. Numbers are passed in from src/config/protocol.ts so the page cannot drift from the
// contract's settings. zh.ts must have the same shape.
export const en = {
  title: "How RATS Swap works",
  intro: "RATS Swap finds the best price for any token on BNB Chain and across chains, and pays the people who invite traders.",
  facts: {
    fee: "fee on every swap",
    inviterShare: "of that fee can go to your inviter",
    payoutValue: "Instant",
    payout: "invite rewards, paid in BNB",
  },
  sections: {
    swap: "Swapping",
    crossChain: "Cross-chain swaps (new in v1.1)",
    fee: "The fee",
    invite: "Invite and earn",
    giveBack: "Give Back (new in v1.2)",
    calculator: "Earnings calculator",
    protection: "Protection",
    safety: "Safety",
    versions: "Version history",
    faq: "Questions",
  },
  swap: {
    intro: "A swap is one transaction from your own wallet. You never deposit anything.",
    steps: [
      { title: "Pick your tokens", body: "Choose what you pay and what you want. Any token works: paste its contract address if it is not on the list." },
      { title: "We compare prices", body: "RATS Swap checks several routing partners and automatically picks the option that gives you the most tokens." },
      { title: "Confirm in your wallet", body: "Selling a token needs one approval first. Paying with BNB needs none." },
      { title: "Tokens arrive", body: "The swap, the fee and the invite rewards all settle in that single transaction." },
    ],
  },
  crossChain: {
    intro: "You can now pay from other chains and receive any token on BNB Chain.",
    points: [
      "Supported chains: BNB Chain, Solana, Ethereum, Base, Arbitrum and Robinhood Chain.",
      "Pick the chain in the token list, choose your tokens, and RATS Swap finds the best route between the two chains.",
      "Your tokens arrive in your wallet on BNB Chain. A cross-chain swap can take a little longer than a normal swap, depending on the chains used.",
    ],
    feePoint: (fee: string) => `The same ${fee} fee and invite rewards apply. The bridge fee is shown before you confirm.`,
  },
  fee: {
    intro: (fee: string) => `Every swap pays ${fee}. It is always taken in BNB, and RATS Swap adds nothing else.`,
    splitTitle: (tradeBnb: number) => `Where the fee on a ${tradeBnb} BNB swap goes (Bronze inviter, no Give Back)`,
    splitNote: "A share with nobody to receive it goes to the treasury.",
    total: "Fee",
    level1: "Level 1 inviter",
    level2: "Level 2 inviter",
    treasury: "Treasury",
    howTitle: "How it is taken",
    routes: [
      { pair: "BNB → token", body: (fee: string) => `${fee} of your BNB is kept. The rest is swapped.` },
      { pair: "Token → BNB", body: (fee: string) => `You receive the BNB, minus ${fee}.` },
      {
        pair: "Token → token",
        body: (fee: string) => `${fee} of the token you sell is turned into BNB for the fee. The rest is swapped to the token you want.`,
      },
    ],
  },
  invite: {
    intro: "Share your link or your invite code. When someone swaps through it, you earn part of the fee on every swap they ever make.",
    tiersTitle: "Your share grows with your team's volume",
    tiersNote: "Team volume is everything the people you invited have traded, counted in BNB. A tier, once reached, is kept.",
    fromVolume: (volume: string) => `from ${volume} BNB`,
    shareOfFee: (share: string) => `${share} of the fee`,
    levelsTitle: "Two levels of rewards",
    you: "You",
    friend: "Someone you invited",
    friendOfFriend: "Someone they invited",
    invites: "invites",
    level1Earn: (min: string, max: string) => `You earn ${min} to ${max} of their fees`,
    level2Earn: (share: string) => `You earn ${share} of their fees`,
    codeTitle: "Invite code (new in v1.1)",
    codeBody:
      "Came without an invite link? Open Invite & Earn, enter your inviter's code and link your wallet. This only works before your first swap with an invite.",
    rulesTitle: "The rules",
    rules: [
      "The first invite link or code a wallet uses is the one that counts.",
      "It is locked on the wallet's first swap with an invite.",
      "Once the wallet signs the invite (free, no gas), it follows the wallet to any phone or browser.",
      "You cannot invite yourself.",
    ],
  },
  giveBack: {
    intro: "Give Back lets you share part of your Level 1 reward with the friends you invite, so both of you earn BNB on every swap they make.",
    howTitle: "How it works",
    steps: [
      "Open Invite & Earn and turn on Give Back.",
      "Choose your Give Back %. That part of your Level 1 reward goes to your friend on every swap they make.",
      "Your friends see their Give Back rewards on the site and can claim them anytime.",
      "You can raise your Give Back % anytime, but you can never lower it. This keeps your friends' rewards safe.",
    ],
    exampleTitle: "Example",
    exampleIntro: (tier: string, share: string, giveBack: string) =>
      `A ${tier} inviter (${share}) sets Give Back to ${giveBack}. On every swap by a friend they invited:`,
    you: "You (Level 1)",
    friend: "Your friend (Give Back)",
    level2: "Level 2 inviter",
    treasury: "Treasury",
    ofTrade: (share: string) => `${share} of the trade`,
    whyTitle: "Why it matters",
    whyBody: "Bigger rewards bring more rats. More rats bring more volume. More volume feeds Fusion, which turns into more buybacks and more holders.",
  },
  calculator: {
    intro: "Move the sliders to see what an inviter earns.",
    level1Volume: "BNB traded by people you invited",
    level2Volume: "BNB traded by people they invited",
    youEarn: "You earn",
    tier: "Tier reached",
    fromLevel1: "From Level 1",
    fromLevel2: "From Level 2",
    note: "The tier is the one this Level 1 volume reaches. On the site, team volume keeps adding up from your first invite.",
  },
  protection: {
    intro: "Three checks run on every quote, before you swap.",
    slippage: {
      title: "Slippage",
      body: (limit: string) =>
        `If the price moves more than your limit (${limit} unless you change it) before the swap lands, the swap is cancelled. You only lose the gas.`,
    },
    impact: {
      title: "Price impact",
      body: "A large swap in a small pool moves the price against you. The loss is shown before you swap.",
      zones: {
        normal: (limit: string) => ({ range: `Under ${limit}`, label: "Swap as usual" }),
        warning: (from: string, to: string) => ({ range: `${from} to ${to}`, label: "Red warning with your loss" }),
        confirm: (limit: string) => ({ range: `Over ${limit}`, label: "You must type “confirm”" }),
      },
    },
    honeypot: {
      title: "Honeypot check",
      body: "A honeypot is a token you can buy but cannot sell. The token you are buying is checked, and any tax it charges is shown.",
      results: [
        { label: "Passed", body: "It could be sold in a test." },
        { label: "Honeypot", body: "It could not be sold. You get a red warning." },
        { label: "Not checked", body: "Too new or unknown to test. Be careful." },
      ],
    },
  },
  safety: {
    items: [
      { title: "Nothing is held", body: "Tokens go from your wallet, through the swap, and back to your wallet. RATS Swap never keeps your funds." },
      {
        title: "Approvals cannot be abused",
        body: "The swap contract can only call its approved routing partners. It can never call a token contract, so nobody, the owner included, can move tokens you approved.",
      },
      { title: "The fee has a ceiling", body: (maxFee: string) => `The contract itself cannot charge more than ${maxFee}.` },
      {
        title: "Rewards are paid by the contract",
        body: "Invite rewards are sent by the swap that earns them. Give Back rewards are held for your friend to claim. Nobody pays them out by hand.",
      },
    ],
    contractsTitle: "Contracts on BNB Chain",
    router: "Swap contract",
    referral: "Invite contract",
  },
  versions: [
    { version: "v1.0", date: "Dec 9, 2026", body: "Launch of RATS Swap on BNB Chain with two-level invite rewards." },
    { version: "v1.1", date: "Dec 11, 2026", body: "Cross-chain swaps and invite codes." },
    { version: "v1.2", date: "Dec 12, 2026", body: "Give Back." },
  ],
  faq: [
    { question: "Do I need an account?", answer: "No. Connect a wallet and swap." },
    {
      question: "Which wallets work?",
      answer:
        "Any wallet that supports the chain you swap on: OKX, Binance, Bitget, TokenPocket, Trust, MetaMask, and most others through WalletConnect. For Solana, use a Solana wallet.",
    },
    {
      question: "Why do I have to approve a token before selling it?",
      answer: "A token can only be sold after you allow the swap contract to move it. That is how swaps on BNB Chain work.",
    },
    {
      question: "Why did my swap fail?",
      answer: "Most often the price moved past your slippage limit. Raise the slippage and try again; meme tokens often need 3% or more.",
    },
    { question: "When are invite rewards paid?", answer: "In the same transaction as the swap that earned them, straight to your wallet, in BNB." },
    {
      question: "When can I claim Give Back rewards?",
      answer: "Anytime. They build up on every swap you make and you claim them from the Invite & Earn page.",
    },
    { question: "Can my inviter lower my Give Back?", answer: "No. Give Back can only be raised, never lowered." },
    { question: "Can I change who invited me?", answer: "No. It is fixed on your first swap with an invite." },
  ],
}

export type DocsContent = typeof en
