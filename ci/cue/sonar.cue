package ci

import (
	"github.com/pyrlyn/ci/pipeline"
	shared "github.com/pyrlyn/ci/steps"
)

// One Linux job: the tests, the build, the browser tests, then the analysis. The repository has no
// linter.
// A pull request starts it once, when it is opened or marked ready for review; drafts and later
// pushes start nothing. Comment `/ci` or `run ci` on the pull request to run it for the last commit
// (ci-command.yml). `manual-result` copies the result of such a run to the commit.
workflows: sonar: {
	name: "SonarQube Cloud"
	on: {
		push: branches:      ["main"]
		pull_request: types: pipeline.#PullRequestTypes
		workflow_dispatch: null
	}
	permissions: contents: "read"

	// A pull request and the manual runs on its branch share a group, so a new run replaces the old one.
	concurrency: pipeline.#Concurrency & {#prefix: "sonar", #push: "ref"}
	jobs: {
		workflows: pipeline.#Generated
		sonar: {
			if:                pipeline.#NotDraft
			"runs-on":         "ubuntu-24.04"
			"timeout-minutes": 15
			permissions: {
				contents:        "read"
				"pull-requests": "read" // find the pull request of a manual run
			}
			steps: [{
				uses: shared.#Actions.checkout.ref
				with: {
					"fetch-depth":         0
					"persist-credentials": false
				}
			}, {
				uses: shared.#Actions.setupNode.ref
				with: {
					"node-version": "26.7.0"
					cache:          "npm"
				}
			}, {
				run: "npm ci"
			}, {
				run: "npm run test:coverage"
			}, {
				run: "npm run build"
			}, {
				run: "npx playwright install --with-deps chromium"
			}, {
				run: "npm run test:e2e"
			}, {
				// A manual run has no pull request event, so the scanner is told which one it analyses.
				name: "Find the pull request of a manual run"
				id:   "pull"
				if:   "github.event_name == 'workflow_dispatch'"
				env: GH_TOKEN: "${{ github.token }}"
				run: """
					args=$(gh api -X GET "repos/$GITHUB_REPOSITORY/pulls" -f state=open \\
					  -f head="$GITHUB_REPOSITORY_OWNER:$GITHUB_REF_NAME" \\
					  --jq '.[0] // empty | "-Dsonar.pullrequest.key=\\(.number) -Dsonar.pullrequest.branch=\\(.head.ref) -Dsonar.pullrequest.base=\\(.base.ref)"')
					echo "args=$args" >> "$GITHUB_OUTPUT"

					"""
			}, {
				name: "SonarQube Cloud analysis"
				if:   "github.repository == 'pyrlyn/rtok-landing' && github.actor != 'dependabot[bot]' && (github.event_name != 'pull_request' || (github.event.pull_request.head.repo.full_name == github.repository && github.event.pull_request.user.login != 'dependabot[bot]'))"
				uses: shared.#Actions.sonar.ref
				with: args:       "${{ steps.pull.outputs.args }}"
				env: SONAR_TOKEN: "${{ secrets.SONAR_TOKEN }}"
			}]
		}
		"manual-result": pipeline.#ManualResult & {needs: ["workflows", "sonar"]}
	}
}
