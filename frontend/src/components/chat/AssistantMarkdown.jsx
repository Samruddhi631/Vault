import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

function AssistantMarkdown({ content }) {
  return (
    <div className="assistant-message-content">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
    </div>
  )
}

export default AssistantMarkdown
