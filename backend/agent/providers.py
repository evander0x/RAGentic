import os
from typing import Optional
from pydantic_ai.providers.openai import OpenAIProvider
from pydantic_ai.models.openai import OpenAIChatModel
import openai
from dotenv import load_dotenv


load_dotenv()


def get_llm_model(model_choice: Optional[str] = None) -> OpenAIChatModel:
    """
    Get LLM model configuration based on environment variables.
    Supports both OpenAI and Qwen (DashScope) models.
    
    Args:
        model_choice: Optional override for model choice
    
    Returns:
        Configured OpenAI-compatible model
    """
    llm_provider = os.getenv('LLM_PROVIDER', 'openai').lower()
    llm_choice = model_choice or os.getenv('LLM_CHOICE', 'gpt-4o-mini')
    
    if llm_provider == 'qwen':
        # Qwen (DashScope) uses OpenAI-compatible API
        api_key = os.getenv('DASHSCOPE_API_KEY', '')
        base_url = os.getenv('QWEN_BASE_URL', 'https://dashscope.aliyuncs.com/compatible-mode/v1')
        
        provider = OpenAIProvider(api_key=api_key, base_url=base_url)
        return OpenAIChatModel(llm_choice, provider=provider)
    else:
        # Default OpenAI
        api_key = os.getenv('OPENAI_API_KEY', '')
        provider = OpenAIProvider(api_key=api_key)
        return OpenAIChatModel(llm_choice, provider=provider)


def get_embedding_client() -> openai.AsyncOpenAI:
    """
    Get embedding client configuration based on environment variables.
    Supports both OpenAI and Qwen (DashScope) embeddings.
    
    Returns:
        Configured OpenAI-compatible client for embeddings
    """
    embedding_provider = os.getenv('EMBEDDING_PROVIDER', 'openai').lower()
    api_key = os.getenv('EMBEDDING_API_KEY', '')
    base_url = os.getenv('EMBEDDING_BASE_URL', None)
    
    if embedding_provider == 'qwen':
        # Qwen (DashScope) uses OpenAI-compatible API
        base_url = base_url or 'https://dashscope.aliyuncs.com/compatible-mode/v1'
        api_key = api_key or os.getenv('DASHSCOPE_API_KEY', '')
    else:
        # Default OpenAI
        api_key = api_key or os.getenv('OPENAI_API_KEY', '')
    
    return openai.AsyncOpenAI(
        api_key=api_key,
        base_url=base_url
    )


def get_embedding_model() -> str:
    """
    Get embedding model name from environment.
    
    Returns:
        Embedding model name
    """
    embedding_provider = os.getenv('EMBEDDING_PROVIDER', 'openai').lower()
    
    if embedding_provider == 'qwen':
        return os.getenv('QWEN_EMBEDDING_MODEL', 'text-embedding-v3')
    else:
        return os.getenv('EMBEDDING_MODEL', 'text-embedding-3-small')
